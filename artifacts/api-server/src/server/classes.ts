import type { Prisma, PrismaClient } from "@prisma/client";
import { z } from "zod";
import { CLASS_CATEGORIES, CLASS_STATUS, ENROLLMENT_STATUS } from "@/domain/constants";
import { parseChinaDateTimeInput } from "@/lib/china-time";

type DbClient = PrismaClient | Prisma.TransactionClient;
type OptionalDateValue = Date | string | null | undefined;
type OptionalNumberValue = number | string | null | undefined;

export type TrainingClassInput = {
  name: string;
  category: string;
  theme: string;
  targetAudience: string;
  description: string;
  courseDirection: string;
  enrollmentStartTime?: OptionalDateValue;
  enrollmentEndTime?: OptionalDateValue;
  minOpenCount?: OptionalNumberValue;
  maxFormalCount?: OptionalNumberValue;
  waitlistEnabled?: boolean | string | null;
  contactName: string;
  contactPhone: string;
  plannedStartTime?: OptionalDateValue;
  checkinTime?: OptionalDateValue;
  location?: string | null;
  durationDays?: OptionalNumberValue;
  fee?: string | null;
  checkinNotice?: string | null;
  attachmentUrl?: string | null;
  syllabus?: string | null;
  paymentInfo?: string | null;
  groupEnrollmentEnabled?: boolean | string | null;
  status: string;
};

const classStatusValues = Object.values(CLASS_STATUS) as [string, ...string[]];
const enrollmentStatusValues = Object.values(ENROLLMENT_STATUS) as [
  string,
  ...string[],
];

const trainingClassInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.enum(CLASS_CATEGORIES),
  theme: z.string().trim().min(1).max(120),
  targetAudience: z.string().trim().min(1).max(1000),
  description: z.string().trim().min(1).max(2000),
  courseDirection: z.string().trim().min(1).max(2000),
  contactName: z.string().trim().min(1).max(50),
  contactPhone: z.string().trim().min(1).max(50),
  status: z.enum(classStatusValues),
});

function parseTrainingClassInput(input: TrainingClassInput) {
  const parsed = trainingClassInputSchema.safeParse(input);
  if (!parsed.success) throw validationError();

  const minOpenCount = parseOptionalPositiveInt(input.minOpenCount);
  const maxFormalCount = parseOptionalPositiveInt(input.maxFormalCount);
  const durationDays = parseOptionalNullablePositiveInt(input.durationDays);

  if (
    minOpenCount !== undefined &&
    maxFormalCount !== undefined &&
    maxFormalCount < minOpenCount
  ) {
    throw validationError();
  }

  return {
    ...parsed.data,
    enrollmentStartTime: parseOptionalDate(
      input.enrollmentStartTime,
      "报名开始时间",
    ),
    enrollmentEndTime: parseOptionalDate(input.enrollmentEndTime, "报名结束时间"),
    minOpenCount,
    maxFormalCount,
    waitlistEnabled: parseOptionalBoolean(input.waitlistEnabled),
    plannedStartTime: parseOptionalDate(input.plannedStartTime, "计划开班时间"),
    checkinTime: parseOptionalDate(input.checkinTime, "报到时间"),
    location: parseOptionalText(input.location, 200),
    durationDays,
    fee: parseOptionalText(input.fee, 100),
    checkinNotice: parseOptionalText(input.checkinNotice, 2000),
    attachmentUrl: parseOptionalText(input.attachmentUrl, 500),
    syllabus: parseOptionalText(input.syllabus, 5000),
    paymentInfo: parseOptionalText(input.paymentInfo, 2000),
    groupEnrollmentEnabled: parseOptionalBoolean(input.groupEnrollmentEnabled),
  };
}

function validationError() {
  const error = new Error("班次信息校验失败");
  error.name = "ValidationError";
  return error;
}

function parseOptionalDate(value: OptionalDateValue, label: string) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (value instanceof Date) return value;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return parseChinaDateTimeInput(trimmed, label);
}

function parseOptionalPositiveInt(value: OptionalNumberValue) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return undefined;
  const parsed =
    typeof value === "number" ? value : Number.parseInt(value.trim(), 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 999) {
    throw validationError();
  }
  return parsed;
}

function parseOptionalNullablePositiveInt(value: OptionalNumberValue) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  return parseOptionalPositiveInt(value);
}

function parseOptionalBoolean(value: boolean | string | null | undefined) {
  if (value === undefined) return undefined;
  if (typeof value === "boolean") return value;
  if (value === null) return false;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
}

function parseOptionalText(value: string | null | undefined, maxLength: number) {
  if (value === undefined) return undefined;
  if (value === null) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLength) throw validationError();
  return trimmed;
}

export async function createTrainingClass(
  prisma: DbClient,
  input: TrainingClassInput,
) {
  const data = parseTrainingClassInput(input);
  return prisma.trainingClass.create({
    data: {
      ...data,
      minOpenCount: data.minOpenCount ?? 40,
      maxFormalCount: data.maxFormalCount ?? 40,
      waitlistEnabled: data.waitlistEnabled ?? true,
    },
  });
}

export async function updateTrainingClass(
  prisma: DbClient,
  id: string,
  input: TrainingClassInput,
) {
  const data = parseTrainingClassInput(input);
  return prisma.trainingClass.update({
    where: { id },
    data,
  });
}

export function listAdminClasses(
  prisma: DbClient,
  filters: { status?: string; keyword?: string } = {},
) {
  return prisma.trainingClass.findMany({
    where: {
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.keyword
        ? {
            OR: [
              { name: { contains: filters.keyword } },
              { theme: { contains: filters.keyword } },
              { targetAudience: { contains: filters.keyword } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function listClassEnrollments(
  prisma: DbClient,
  classId: string,
  filters: {
    status?: string;
    notificationStatus?: string;
    keyword?: string;
    createdFrom?: Date | string;
    createdTo?: Date | string;
  } = {},
) {
  const keywordWhere = filters.keyword
    ? {
        OR: [
          { name: { contains: filters.keyword } },
          { organization: { contains: filters.keyword } },
          { position: { contains: filters.keyword } },
          { mobile: { contains: filters.keyword } },
        ],
      }
    : {};
  const createdAt = buildCreatedAtFilter(filters.createdFrom, filters.createdTo);
  const enrollmentWhere = {
    classId,
    ...(filters.status ? { status: filters.status } : {}),
    ...(filters.notificationStatus
      ? { notificationStatus: filters.notificationStatus }
      : {}),
    ...(createdAt ? { createdAt } : {}),
    ...keywordWhere,
  };

  const [trainingClass, enrollments, total, formal, waitlist] =
    await Promise.all([
      prisma.trainingClass.findUniqueOrThrow({ where: { id: classId } }),
      prisma.enrollment.findMany({
        where: enrollmentWhere,
        orderBy: { createdAt: "asc" },
      }),
      prisma.enrollment.count({ where: { classId } }),
      prisma.enrollment.count({ where: { classId, status: "FORMAL" } }),
      prisma.enrollment.count({ where: { classId, status: "WAITLIST" } }),
    ]);

  return {
    trainingClass,
    enrollments,
    summary: { total, formal, waitlist },
  };
}

function buildCreatedAtFilter(
  createdFrom?: Date | string,
  createdTo?: Date | string,
) {
  const gte = parseDateBoundary(createdFrom, "from");
  const lte = parseDateBoundary(createdTo, "to");
  if (!gte && !lte) return undefined;
  return {
    ...(gte ? { gte } : {}),
    ...(lte ? { lte } : {}),
  };
}

function parseDateBoundary(value: Date | string | undefined, side: "from" | "to") {
  if (!value) return undefined;
  if (value instanceof Date) return value;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const suffix = side === "from" ? "00:00:00" : "23:59:59";
    return new Date(`${trimmed}T${suffix}+08:00`);
  }
  return parseChinaDateTimeInput(
    trimmed,
    side === "from" ? "开始日期" : "结束日期",
  );
}

export async function refreshClassEnrollmentCounts(
  prisma: DbClient,
  classId: string,
) {
  const [formalCount, waitlistCount] = await Promise.all([
    prisma.enrollment.count({ where: { classId, status: "FORMAL" } }),
    prisma.enrollment.count({ where: { classId, status: "WAITLIST" } }),
  ]);

  return prisma.trainingClass.update({
    where: { id: classId },
    data: {
      currentFormalCount: formalCount,
      currentWaitlistCount: waitlistCount,
    },
  });
}

export function updateEnrollmentStatus(
  prisma: PrismaClient,
  enrollmentId: string,
  status: string,
  options: { expectedClassId?: string } = {},
) {
  if (!enrollmentStatusValues.includes(status)) {
    throw new Error("无效的报名状态");
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.enrollment.findUniqueOrThrow({
      where: { id: enrollmentId },
      select: { classId: true },
    });
    if (
      options.expectedClassId &&
      existing.classId !== options.expectedClassId
    ) {
      throw new Error("报名记录不属于当前班次");
    }

    if (status === ENROLLMENT_STATUS.FORMAL) {
      const [trainingClass, formalCount] = await Promise.all([
        tx.trainingClass.findUniqueOrThrow({
          where: { id: existing.classId },
          select: { maxFormalCount: true },
        }),
        tx.enrollment.count({
          where: {
            classId: existing.classId,
            status: ENROLLMENT_STATUS.FORMAL,
            NOT: { id: enrollmentId },
          },
        }),
      ]);

      if (formalCount >= trainingClass.maxFormalCount) {
        throw new Error("正式名额已满，无法转为正式报名");
      }
    }

    const enrollment = await tx.enrollment.update({
      where: { id: enrollmentId },
      data: { status },
    });

    await refreshClassEnrollmentCounts(tx, enrollment.classId);
    return enrollment;
  });
}

export function listPublishedClasses(
  prisma: DbClient,
  filters: { category?: string; keyword?: string },
) {
  return prisma.trainingClass.findMany({
    where: {
      status: { in: ["PUBLISHED", "READY_TO_OPEN", "NOTIFIED"] },
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.keyword
        ? {
            OR: [
              { name: { contains: filters.keyword } },
              { theme: { contains: filters.keyword } },
              { targetAudience: { contains: filters.keyword } },
            ],
          }
        : {}),
    },
    orderBy: [{ category: "asc" }, { createdAt: "asc" }],
  });
}

export function getPublicClass(prisma: DbClient, id: string) {
  return prisma.trainingClass.findFirst({
    where: {
      id,
      status: { in: ["PUBLISHED", "READY_TO_OPEN", "NOTIFIED", "CLOSED", "ENDED"] },
    },
  });
}
