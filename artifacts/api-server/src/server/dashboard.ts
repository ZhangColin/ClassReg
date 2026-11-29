import type { Prisma, PrismaClient } from "@prisma/client";

type DbClient = PrismaClient | Prisma.TransactionClient;

type DashboardOptions = {
  now?: Date;
};

const publishedStatuses = ["PUBLISHED", "READY_TO_OPEN", "NOTIFIED"];

export async function getAdminDashboard(
  prisma: DbClient,
  options: DashboardOptions = {},
) {
  const now = options.now ?? new Date();
  const todayRange = getChinaDayRange(now);

  const [
    publishedClassCount,
    recruitingClassCount,
    readyClassCount,
    totalEnrollmentCount,
    waitlistEnrollmentCount,
    todayNewEnrollmentCount,
    notificationLogs,
    classes,
    visits,
    enrollments,
  ] = await Promise.all([
    prisma.trainingClass.count({
      where: { status: { in: publishedStatuses } },
    }),
    prisma.trainingClass.count({ where: { status: "PUBLISHED" } }),
    prisma.trainingClass.count({ where: { status: "READY_TO_OPEN" } }),
    prisma.enrollment.count(),
    prisma.enrollment.count({ where: { status: "WAITLIST" } }),
    prisma.enrollment.count({
      where: { createdAt: { gte: todayRange.start, lte: todayRange.end } },
    }),
    prisma.notificationLog.findMany({
      select: { status: true },
    }),
    prisma.trainingClass.findMany({
      orderBy: [{ status: "asc" }, { updatedAt: "desc" }],
      include: {
        enrollments: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: { name: true, createdAt: true },
        },
      },
    }),
    prisma.visitEvent.findMany({
      select: { source: true, classId: true },
    }),
    prisma.enrollment.findMany({
      select: { organization: true, classId: true, status: true },
    }),
  ]);

  const sentLogs = notificationLogs.filter((log) => log.status === "SENT").length;
  const notificationSuccessRate =
    notificationLogs.length === 0
      ? 0
      : Math.round((sentLogs / notificationLogs.length) * 100);

  const classVisitCounts = countBy(
    visits.filter((visit) => Boolean(visit.classId)),
    (visit) => visit.classId ?? "",
  );
  const classEnrollmentCounts = countBy(enrollments, (item) => item.classId);

  return {
    metrics: {
      publishedClassCount,
      recruitingClassCount,
      readyClassCount,
      totalEnrollmentCount,
      waitlistEnrollmentCount,
      todayNewEnrollmentCount,
      notificationSuccessRate,
    },
    classProgress: classes.map((trainingClass) => {
      const enrollmentCount = classEnrollmentCounts.get(trainingClass.id) ?? 0;
      const visitCount = classVisitCounts.get(trainingClass.id) ?? 0;
      return {
        id: trainingClass.id,
        name: trainingClass.name,
        category: trainingClass.category,
        status: trainingClass.status,
        formalCount: trainingClass.currentFormalCount,
        waitlistCount: trainingClass.currentWaitlistCount,
        minOpenCount: trainingClass.minOpenCount,
        maxFormalCount: trainingClass.maxFormalCount,
        progressPercent:
          trainingClass.maxFormalCount > 0
            ? Math.min(
                100,
                Math.round(
                  (trainingClass.currentFormalCount /
                    trainingClass.maxFormalCount) *
                    100,
                ),
              )
            : 0,
        latestEnrollmentName: trainingClass.enrollments[0]?.name ?? null,
        latestEnrollmentAt: trainingClass.enrollments[0]?.createdAt ?? null,
        visitCount,
        enrollmentCount,
        conversionRate:
          visitCount > 0 ? Math.round((enrollmentCount / visitCount) * 100) : 0,
      };
    }),
    sourceVisits: toRanking(countBy(visits, (visit) => visit.source), "source"),
    organizationRanking: toRanking(
      countBy(enrollments, (enrollment) => enrollment.organization),
      "organization",
    ).slice(0, 10),
  };
}

function getChinaDayRange(now: Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  const day = `${value("year")}-${value("month")}-${value("day")}`;

  return {
    start: new Date(`${day}T00:00:00+08:00`),
    end: new Date(`${day}T23:59:59.999+08:00`),
  };
}

function countBy<T>(items: readonly T[], getKey: (item: T) => string) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = getKey(item);
    if (!key) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

function toRanking<TKey extends string>(
  counts: Map<string, number>,
  keyName: TKey,
) {
  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .map(([key, count]) => ({ [keyName]: key, count }) as Record<TKey, string> & {
      count: number;
    });
}
