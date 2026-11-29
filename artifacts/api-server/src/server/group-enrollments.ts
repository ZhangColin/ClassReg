import * as XLSX from "xlsx";
import type { PrismaClient } from "@prisma/client";
import { allocateEnrollmentStatus, nextClassStatus } from "@/domain/capacity";

const MOBILE_RE = /^1[3-9]\d{9}$/;
const ID_NUMBER_RE = /^\d{17}[\dX]$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type RawMember = {
  name: string;
  gender: string;
  ethnicity: string;
  organization: string;
  position: string;
  mobile: string;
  idNumber?: string;
  email?: string;
};

export type MemberValidationError = {
  row: number;
  field: string;
  message: string;
};

export function buildGroupEnrollmentTemplate(): Buffer {
  const wb = XLSX.utils.book_new();
  const headers = ["姓名", "性别", "民族", "单位", "职务", "手机号", "身份证号", "邮箱"];
  const example = [
    ["张三（联系人，不计入正式名额）", "男", "汉族", "示例单位", "处长", "13800000001", "110101199001011234", "zhangsan@example.com"],
    ["李四", "女", "汉族", "示例单位", "科员", "13800000002", "", ""],
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, ...example]);
  ws["!cols"] = headers.map((h) => ({ wch: Math.max(h.length * 2, 18) }));
  XLSX.utils.book_append_sheet(wb, ws, "团体报名名单");
  return Buffer.from(XLSX.write(wb, { type: "buffer", bookType: "xlsx" }));
}

export function parseExcelMembers(buffer: Buffer): {
  members: RawMember[];
  errors: MemberValidationError[];
} {
  const wb = XLSX.read(buffer, { type: "buffer" });
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows: string[][] = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" }) as string[][];

  if (rows.length < 2) {
    return { members: [], errors: [{ row: 0, field: "文件", message: "Excel 无数据行" }] };
  }

  const dataRows = rows.slice(1); // skip header
  const members: RawMember[] = [];
  const errors: MemberValidationError[] = [];

  dataRows.forEach((row, idx) => {
    const rowNum = idx + 2; // 1-indexed + header
    const [name, gender, ethnicity, organization, position, mobile, idNumber, email] = row.map(
      (v) => String(v ?? "").trim()
    );

    if (!name && !mobile) return; // skip truly empty rows

    const rowErrors: MemberValidationError[] = [];

    if (!name) rowErrors.push({ row: rowNum, field: "姓名", message: `第${rowNum}行姓名不能为空` });
    if (!gender) rowErrors.push({ row: rowNum, field: "性别", message: `第${rowNum}行性别不能为空` });
    if (!ethnicity) rowErrors.push({ row: rowNum, field: "民族", message: `第${rowNum}行民族不能为空` });
    if (!organization) rowErrors.push({ row: rowNum, field: "单位", message: `第${rowNum}行单位不能为空` });
    if (!position) rowErrors.push({ row: rowNum, field: "职务", message: `第${rowNum}行职务不能为空` });

    if (!mobile) {
      rowErrors.push({ row: rowNum, field: "手机号", message: `第${rowNum}行手机号不能为空` });
    } else if (!MOBILE_RE.test(mobile)) {
      rowErrors.push({ row: rowNum, field: "手机号", message: `第${rowNum}行手机号格式不正确（应为11位大陆手机号）` });
    }

    if (idNumber && !ID_NUMBER_RE.test(idNumber)) {
      rowErrors.push({ row: rowNum, field: "身份证号", message: `第${rowNum}行身份证号格式不正确（应为18位）` });
    }

    if (email && !EMAIL_RE.test(email)) {
      rowErrors.push({ row: rowNum, field: "邮箱", message: `第${rowNum}行邮箱格式不正确` });
    }

    if (rowErrors.length > 0) {
      errors.push(...rowErrors);
    } else {
      members.push({
        name,
        gender,
        ethnicity,
        organization,
        position,
        mobile,
        idNumber: idNumber || undefined,
        email: email || undefined,
      });
    }
  });

  return { members, errors };
}

export async function submitGroupEnrollment(
  prisma: PrismaClient,
  payload: {
    classId: string;
    members: RawMember[];
    source?: string;
    deviceType?: string;
    ip?: string;
  }
) {
  const { classId, members, source = "direct", deviceType = "unknown", ip } = payload;

  if (!members || members.length < 2) {
    throw Object.assign(new Error("团体报名至少需要1名联系人和1名参训学员"), { name: "ValidationError" });
  }

  return prisma.$transaction(async (tx) => {
    const trainingClass = await tx.trainingClass.findUnique({ where: { id: classId } });
    if (!trainingClass || !["PUBLISHED", "READY_TO_OPEN"].includes(trainingClass.status)) {
      throw new Error("该班次当前不可报名");
    }
    if (!trainingClass.groupEnrollmentEnabled) {
      throw new Error("该班次未开启团体报名");
    }

    // Count individual FORMAL enrollments
    const individualFormalCount = await tx.enrollment.count({ where: { classId, status: "FORMAL" } });
    // Count group FORMAL member slots (sum memberCount across group enrollments)
    const groupFormalAgg = await tx.groupEnrollment.aggregate({
      where: { classId, status: "FORMAL" },
      _sum: { memberCount: true },
    });
    const groupFormalCount = groupFormalAgg._sum.memberCount ?? 0;
    const totalFormal = individualFormalCount + groupFormalCount;

    // Formal members = members minus the contact (row 0)
    const formalMembers = members.slice(1);
    const formalMemberCount = formalMembers.length;

    const allocation = allocateEnrollmentStatus({
      formalCount: totalFormal,
      maxFormalCount: trainingClass.maxFormalCount,
      waitlistEnabled: trainingClass.waitlistEnabled,
    });

    if (allocation === "FULL") {
      throw new Error("该班次名额已满，暂不接受新的报名。");
    }

    const groupEnrollment = await tx.groupEnrollment.create({
      data: {
        classId,
        className: trainingClass.name,
        status: allocation,
        memberCount: formalMemberCount,
        source,
        deviceType,
        ip,
        members: {
          create: members.map((m, idx) => ({
            isContact: idx === 0,
            name: m.name,
            gender: m.gender,
            ethnicity: m.ethnicity,
            organization: m.organization,
            position: m.position,
            mobile: m.mobile,
            idNumber: m.idNumber,
            email: m.email,
          })),
        },
      },
    });

    const nextFormalCount = totalFormal + (allocation === "FORMAL" ? formalMemberCount : 0);
    const updatedStatus = nextClassStatus({
      currentStatus: trainingClass.status as Parameters<typeof nextClassStatus>[0]["currentStatus"],
      formalCount: nextFormalCount,
      minOpenCount: trainingClass.minOpenCount,
    });

    await tx.trainingClass.update({
      where: { id: classId },
      data: {
        currentFormalCount: nextFormalCount,
        status: updatedStatus,
      },
    });

    return groupEnrollment;
  });
}

export async function listGroupEnrollments(
  prisma: PrismaClient,
  filters: { classId?: string } = {}
) {
  return prisma.groupEnrollment.findMany({
    where: filters.classId ? { classId: filters.classId } : {},
    include: { members: { orderBy: { createdAt: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getGroupEnrollmentDetail(prisma: PrismaClient, id: string) {
  return prisma.groupEnrollment.findUnique({
    where: { id },
    include: {
      members: { orderBy: { createdAt: "asc" } },
      trainingClass: { select: { name: true, status: true } },
    },
  });
}
