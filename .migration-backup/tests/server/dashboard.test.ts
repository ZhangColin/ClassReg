import { PrismaClient } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CLASS_CATEGORIES } from "@/domain/constants";
import { getAdminDashboard } from "@/server/dashboard";
import { resetTestDb } from "../helpers/test-db";

let prisma: PrismaClient;

beforeEach(async () => {
  prisma = await resetTestDb();
});

afterEach(async () => {
  await prisma.$disconnect();
});

function classData(name: string, status: string) {
  return {
    name,
    category: CLASS_CATEGORIES[0],
    theme: `${name} theme`,
    targetAudience: "target audience",
    description: "description",
    courseDirection: "course direction",
    contactName: "admin",
    contactPhone: "010-00000000",
    status,
  };
}

describe("getAdminDashboard", () => {
  it("returns PRD dashboard metrics, class progress, sources, and org ranking", async () => {
    const now = new Date("2026-06-22T10:00:00+08:00");
    const published = await prisma.trainingClass.create({
      data: {
        ...classData("Published class", "PUBLISHED"),
        currentFormalCount: 1,
        currentWaitlistCount: 1,
        maxFormalCount: 40,
      },
    });
    const ready = await prisma.trainingClass.create({
      data: {
        ...classData("Ready class", "READY_TO_OPEN"),
        currentFormalCount: 40,
        maxFormalCount: 40,
      },
    });
    await prisma.trainingClass.create({
      data: classData("Draft class", "DRAFT"),
    });

    const todayEnrollment = await prisma.enrollment.create({
      data: {
        classId: ready.id,
        className: ready.name,
        name: "Today Student",
        gender: "男",
        organization: "A Bureau",
        position: "Director",
        ethnicity: "汉族",
        mobile: "13800138000",
        status: "FORMAL",
        createdAt: now,
      },
    });
    await prisma.enrollment.createMany({
      data: [
        {
          classId: published.id,
          className: published.name,
          name: "Waitlist Student",
          gender: "女",
          organization: "A Bureau",
          position: "Manager",
          ethnicity: "汉族",
          mobile: "13800138001",
          status: "WAITLIST",
          createdAt: new Date("2026-06-21T09:00:00+08:00"),
        },
        {
          classId: published.id,
          className: published.name,
          name: "Other Student",
          gender: "男",
          organization: "B Museum",
          position: "Teacher",
          ethnicity: "汉族",
          mobile: "13800138002",
          status: "FORMAL",
          createdAt: new Date("2026-06-21T10:00:00+08:00"),
        },
      ],
    });

    await prisma.visitEvent.createMany({
      data: [
        { path: "/", source: "qr", deviceType: "mobile" },
        {
          path: `/classes/${ready.id}/register`,
          classId: ready.id,
          source: "qr",
          deviceType: "mobile",
        },
        {
          path: `/classes/${ready.id}`,
          classId: ready.id,
          source: "direct",
          deviceType: "desktop",
        },
      ],
    });
    await prisma.notificationLog.createMany({
      data: [
        {
          classId: ready.id,
          enrollmentId: todayEnrollment.id,
          mobile: todayEnrollment.mobile,
          content: "ok",
          channel: "SIMULATED_SMS",
          status: "SENT",
          sentBy: "admin",
        },
        {
          classId: ready.id,
          enrollmentId: todayEnrollment.id,
          mobile: todayEnrollment.mobile,
          content: "failed",
          channel: "SIMULATED_SMS",
          status: "FAILED",
          sentBy: "admin",
        },
      ],
    });

    const dashboard = await getAdminDashboard(prisma, { now });

    expect(dashboard.metrics).toMatchObject({
      publishedClassCount: 2,
      recruitingClassCount: 1,
      readyClassCount: 1,
      totalEnrollmentCount: 3,
      waitlistEnrollmentCount: 1,
      todayNewEnrollmentCount: 1,
      notificationSuccessRate: 50,
    });
    expect(dashboard.sourceVisits).toEqual([
      { source: "qr", count: 2 },
      { source: "direct", count: 1 },
    ]);
    expect(dashboard.organizationRanking[0]).toEqual({
      organization: "A Bureau",
      count: 2,
    });
    expect(
      dashboard.classProgress.find((item) => item.id === ready.id),
    ).toMatchObject({
      name: "Ready class",
      progressPercent: 100,
      latestEnrollmentName: "Today Student",
    });
  });
});
