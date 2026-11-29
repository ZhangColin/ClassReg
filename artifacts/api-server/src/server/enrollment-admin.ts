import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import { formatChinaDateTimeInput } from "@/lib/china-time";
import { refreshClassEnrollmentCounts } from "./classes";
import { sendClassNotification } from "./notifications";

type DbClient = PrismaClient | Prisma.TransactionClient;

export type EnrollmentInfoInput = {
  name: string;
  gender: string;
  organization: string;
  position: string;
  ethnicity: string;
  mobile: string;
  email?: string;
};

const mobilePattern = /^1[3-9]\d{9}$/;
const enrollmentInfoSchema = z.object({
  name: z.string().trim().min(2).max(20),
  gender: z.string().trim().min(1).max(10),
  organization: z.string().trim().min(2).max(100),
  position: z.string().trim().min(2).max(50),
  ethnicity: z.string().trim().min(1).max(20),
  mobile: z.string().trim().regex(mobilePattern),
  email: z.string().trim().email().max(100).optional().or(z.literal("")),
});

export async function getEnrollmentDetail(
  prisma: DbClient,
  classId: string,
  enrollmentId: string,
) {
  const [trainingClass, enrollment] = await Promise.all([
    prisma.trainingClass.findUniqueOrThrow({ where: { id: classId } }),
    prisma.enrollment.findFirstOrThrow({
      where: { id: enrollmentId, classId },
    }),
  ]);

  return { trainingClass, enrollment };
}

export async function updateEnrollmentInfo(
  prisma: DbClient,
  classId: string,
  enrollmentId: string,
  input: EnrollmentInfoInput,
) {
  const parsed = enrollmentInfoSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("报名信息校验失败");
  }

  await prisma.enrollment.findFirstOrThrow({
    where: { id: enrollmentId, classId },
    select: { id: true },
  });

  try {
    return await prisma.enrollment.update({
      where: { id: enrollmentId },
      data: {
        ...parsed.data,
        email: parsed.data.email ? parsed.data.email : null,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error("该手机号已报名当前班次");
    }
    throw error;
  }
}

export async function deleteEnrollmentRecord(
  prisma: PrismaClient,
  classId: string,
  enrollmentId: string,
) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.enrollment.findFirstOrThrow({
      where: { id: enrollmentId, classId },
    });
    await tx.enrollment.delete({ where: { id: enrollmentId } });
    await refreshClassEnrollmentCounts(tx, classId);
    return existing;
  });
}

export async function sendSingleEnrollmentNotification(
  prisma: PrismaClient,
  input: { classId: string; enrollmentId: string; sentBy: string },
) {
  const { trainingClass, enrollment } = await getEnrollmentDetail(
    prisma,
    input.classId,
    input.enrollmentId,
  );
  if (enrollment.status === "CANCELED") {
    throw new Error("已取消报名记录不能发送通知");
  }
  if (
    !trainingClass.plannedStartTime ||
    !trainingClass.checkinTime ||
    !trainingClass.location
  ) {
    throw new Error("请先完善开班通知信息");
  }

  return sendClassNotification(prisma, {
    classId: input.classId,
    sentBy: input.sentBy,
    includeWaitlist: enrollment.status === "WAITLIST",
    selectedEnrollmentIds: [input.enrollmentId],
    startTime: formatChinaDateTimeInput(trainingClass.plannedStartTime),
    checkinTime: formatChinaDateTimeInput(trainingClass.checkinTime),
    location: trainingClass.location,
    contactName: trainingClass.contactName,
    contactPhone: trainingClass.contactPhone,
    note: trainingClass.checkinNotice ?? "",
  });
}
