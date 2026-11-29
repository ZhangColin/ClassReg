import { Prisma, type PrismaClient } from "@prisma/client";
import * as XLSX from "xlsx";
import { allocateEnrollmentStatus, nextClassStatus } from "@/domain/capacity";
import { ENROLLMENT_EXPORT_HEADERS, toEnrollmentExportRows } from "@/domain/export";
import { parseRegistrationInput } from "@/domain/validation";
import { hashPassword, verifyPassword } from "@/lib/auth";

type RegistrationPayload = Record<string, unknown> & { ip?: string };

export async function registerForClass(
  prisma: PrismaClient,
  payload: RegistrationPayload,
) {
  const parsed = parseRegistrationInput(payload);
  if (!parsed.success) {
    const error = new Error("报名信息校验失败");
    error.name = "ValidationError";
    throw Object.assign(error, { errors: parsed.errors });
  }

  return prisma.$transaction(async (tx) => {
    const trainingClass = await tx.trainingClass.findUnique({
      where: { id: parsed.data.classId },
    });
    if (!trainingClass || !["PUBLISHED", "READY_TO_OPEN"].includes(trainingClass.status)) {
      throw new Error("该班次当前不可报名");
    }

    const [individualFormalCount, waitlistCount, groupFormalAgg] = await Promise.all([
      tx.enrollment.count({
        where: { classId: trainingClass.id, status: "FORMAL" },
      }),
      tx.enrollment.count({
        where: { classId: trainingClass.id, status: "WAITLIST" },
      }),
      tx.groupEnrollment.aggregate({
        where: { classId: trainingClass.id, status: "FORMAL" },
        _sum: { memberCount: true },
      }),
    ]);

    // Total formal = individual rows + group member slots
    const groupFormalCount = groupFormalAgg._sum.memberCount ?? 0;
    const formalCount = individualFormalCount + groupFormalCount;

    const allocation = allocateEnrollmentStatus({
      formalCount,
      maxFormalCount: trainingClass.maxFormalCount,
      waitlistEnabled: trainingClass.waitlistEnabled,
    });

    if (allocation === "FULL") {
      throw new Error("该班次名额已满，暂不接受新的报名。");
    }

    const existingStudent = await tx.student.findUnique({
      where: { mobile: parsed.data.mobile },
    });
    if (existingStudent) {
      const passwordMatches = await verifyPassword(
        parsed.data.password,
        existingStudent.passwordHash,
      );
      if (!passwordMatches) {
        const error = new Error("报名信息校验失败");
        error.name = "ValidationError";
        throw Object.assign(error, {
          errors: { password: "该手机号已设置登录密码，请输入相同的密码" },
        });
      }
    } else {
      await tx.student.create({
        data: {
          mobile: parsed.data.mobile,
          passwordHash: await hashPassword(parsed.data.password),
          name: parsed.data.name,
        },
      });
    }

    try {
      const enrollment = await tx.enrollment.create({
        data: {
          classId: trainingClass.id,
          className: trainingClass.name,
          registrationType: parsed.data.registrationType,
          headCount: parsed.data.headCount,
          name: parsed.data.name,
          gender: parsed.data.gender,
          organization: parsed.data.organization,
          position: parsed.data.position,
          ethnicity: parsed.data.ethnicity,
          mobile: parsed.data.mobile,
          email: parsed.data.email,
          status: allocation,
          notificationStatus: "UNSENT",
          source: parsed.data.source,
          deviceType: parsed.data.deviceType,
          ip: payload.ip,
        },
      });

      const nextFormalCount = formalCount + (allocation === "FORMAL" ? (parsed.data.headCount ?? 1) : 0);
      const nextWaitlistCount =
        waitlistCount + (allocation === "WAITLIST" ? 1 : 0);
      const updatedStatus = nextClassStatus({
        currentStatus: trainingClass.status as Parameters<typeof nextClassStatus>[0]["currentStatus"],
        formalCount: nextFormalCount,
        minOpenCount: trainingClass.minOpenCount,
      });

      await tx.trainingClass.update({
        where: { id: trainingClass.id },
        data: {
          currentFormalCount: nextFormalCount,
          currentWaitlistCount: nextWaitlistCount,
          status: updatedStatus,
        },
      });

      if (
        trainingClass.status !== "READY_TO_OPEN" &&
        updatedStatus === "READY_TO_OPEN"
      ) {
        await tx.adminReminder.create({
          data: {
            classId: trainingClass.id,
            type: "CLASS_READY_TO_OPEN",
            message: `《${trainingClass.name}》已达到成班人数，请确认开班信息并发送通知。`,
          },
        });
      }

      return enrollment;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        throw new Error("您已报名该班次，请勿重复提交。");
      }
      throw error;
    }
  });
}

export async function buildEnrollmentWorkbook(
  prisma: PrismaClient,
  classId: string,
) {
  const enrollments = await prisma.enrollment.findMany({
    where: { classId },
    orderBy: { createdAt: "asc" },
  });
  const rows = toEnrollmentExportRows(enrollments);
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows, {
    header: [...ENROLLMENT_EXPORT_HEADERS],
  });
  XLSX.utils.book_append_sheet(workbook, sheet, "报名名单");
  return Buffer.from(XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }));
}
