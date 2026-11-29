import { PrismaClient } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CLASS_CATEGORIES } from "@/domain/constants";
import {
  deleteEnrollmentRecord,
  getEnrollmentDetail,
  sendSingleEnrollmentNotification,
  updateEnrollmentInfo,
} from "@/server/enrollment-admin";
import { resetTestDb } from "../helpers/test-db";

let prisma: PrismaClient;
let classId: string;
let enrollmentId: string;

beforeEach(async () => {
  prisma = await resetTestDb();
  const trainingClass = await prisma.trainingClass.create({
    data: {
      name: "Admin enrollment class",
      category: CLASS_CATEGORIES[0],
      theme: "theme",
      targetAudience: "target audience",
      description: "description",
      courseDirection: "course direction",
      contactName: "admin",
      contactPhone: "010-00000000",
      status: "READY_TO_OPEN",
      currentFormalCount: 1,
      plannedStartTime: new Date("2026-07-01T09:00:00+08:00"),
      checkinTime: new Date("2026-06-30T14:00:00+08:00"),
      location: "北京",
      checkinNotice: "请携带身份证",
    },
  });
  classId = trainingClass.id;
  const enrollment = await prisma.enrollment.create({
    data: {
      classId,
      className: trainingClass.name,
      name: "Original Student",
      gender: "男",
      organization: "Original Org",
      position: "Director",
      ethnicity: "汉族",
      mobile: "13800138000",
      status: "FORMAL",
    },
  });
  enrollmentId = enrollment.id;
});

afterEach(async () => {
  await prisma.$disconnect();
});

describe("enrollment admin operations", () => {
  it("loads and updates an enrollment detail record", async () => {
    const detail = await getEnrollmentDetail(prisma, classId, enrollmentId);
    expect(detail.enrollment.name).toBe("Original Student");

    const updated = await updateEnrollmentInfo(prisma, classId, enrollmentId, {
      name: "Updated Student",
      gender: "女",
      organization: "Updated Org",
      position: "Deputy Director",
      ethnicity: "汉族",
      mobile: "13800138009",
    });

    expect(updated).toMatchObject({
      name: "Updated Student",
      gender: "女",
      organization: "Updated Org",
      mobile: "13800138009",
    });
  });

  it("rejects duplicate mobile numbers inside the same class", async () => {
    await prisma.enrollment.create({
      data: {
        classId,
        className: "Admin enrollment class",
        name: "Other Student",
        gender: "男",
        organization: "Other Org",
        position: "Director",
        ethnicity: "汉族",
        mobile: "13800138010",
        status: "WAITLIST",
      },
    });

    await expect(
      updateEnrollmentInfo(prisma, classId, enrollmentId, {
        name: "Updated Student",
        gender: "女",
        organization: "Updated Org",
        position: "Deputy Director",
        ethnicity: "汉族",
        mobile: "13800138010",
      }),
    ).rejects.toThrow("该手机号已报名当前班次");
  });

  it("deletes erroneous enrollments and refreshes class counts", async () => {
    await deleteEnrollmentRecord(prisma, classId, enrollmentId);

    await expect(
      prisma.enrollment.findUniqueOrThrow({ where: { id: enrollmentId } }),
    ).rejects.toThrow();
    const trainingClass = await prisma.trainingClass.findUniqueOrThrow({
      where: { id: classId },
    });
    expect(trainingClass.currentFormalCount).toBe(0);
  });

  it("sends a single notification using saved class notification info", async () => {
    const result = await sendSingleEnrollmentNotification(prisma, {
      classId,
      enrollmentId,
      sentBy: "admin",
    });

    expect(result).toEqual({ sent: 1, failed: 0 });
    const enrollment = await prisma.enrollment.findUniqueOrThrow({
      where: { id: enrollmentId },
    });
    expect(enrollment.notificationStatus).toBe("SENT");
    const log = await prisma.notificationLog.findFirstOrThrow({
      where: { enrollmentId },
    });
    expect(log.content).toContain("/notice/");
  });
});
