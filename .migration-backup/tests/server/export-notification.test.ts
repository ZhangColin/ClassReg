import { PrismaClient } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { seedDatabase } from "../../prisma/seed";
import {
  readFirstSheetHeader,
  readFirstSheetRows,
} from "../helpers/assert-excel";
import { buildEnrollmentWorkbook } from "@/server/enrollments";
import {
  saveClassNotificationInfo,
  sendClassNotification,
} from "@/server/notifications";
import { resetTestDb } from "../helpers/test-db";

let prisma: PrismaClient;
let classId: string;

beforeEach(async () => {
  prisma = await resetTestDb();
  await seedDatabase(prisma);
  const trainingClass = await prisma.trainingClass.findFirstOrThrow();
  classId = trainingClass.id;
  await prisma.trainingClass.update({
    where: { id: classId },
    data: {
      status: "READY_TO_OPEN",
      currentFormalCount: 1,
      plannedStartTime: new Date("2026-07-01T09:00:00+08:00"),
      checkinTime: new Date("2026-06-30T14:00:00+08:00"),
      location: "北京",
      checkinNotice: "请携带身份证。",
    },
  });
  await prisma.enrollment.create({
    data: {
      classId,
      className: trainingClass.name,
      name: "周九",
      gender: "女",
      organization: "测试单位",
      position: "测试职务",
      ethnicity: "汉族",
      mobile: "13400134000",
      status: "FORMAL",
    },
  });
});

afterEach(async () => {
  await prisma.$disconnect();
});

describe("exports and notifications", () => {
  it("exports enrollment rows with PRD fields", async () => {
    const buffer = await buildEnrollmentWorkbook(prisma, classId);
    const rows = readFirstSheetRows(buffer);

    expect(rows[0]["班次名称"]).toBeTruthy();
    expect(rows[0]["姓名"]).toBe("周九");
    expect(rows[0]["通知状态"]).toBe("未通知");
  });

  it("exports PRD headers even when a class has no enrollments", async () => {
    await prisma.enrollment.deleteMany({ where: { classId } });

    const buffer = await buildEnrollmentWorkbook(prisma, classId);
    const header = readFirstSheetHeader(buffer);

    expect(header).toEqual([
      "班次名称",
      "姓名",
      "性别",
      "单位",
      "职务",
      "民族",
      "手机",
      "报名时间",
      "报名状态",
      "通知状态",
    ]);
  });

  it("saves class notification info without sending messages", async () => {
    await saveClassNotificationInfo(prisma, {
      classId,
      startTime: "2026-08-01 09:30",
      checkinTime: "2026-07-31 15:00",
      location: "北京东院区",
      contactName: "教务老师",
      contactPhone: "010-88888888",
      note: "请提前完成报到。",
    });

    const trainingClass = await prisma.trainingClass.findUniqueOrThrow({
      where: { id: classId },
    });
    const logs = await prisma.notificationLog.count({ where: { classId } });

    expect(trainingClass.plannedStartTime?.toISOString()).toBe(
      "2026-08-01T01:30:00.000Z",
    );
    expect(trainingClass.checkinTime?.toISOString()).toBe(
      "2026-07-31T07:00:00.000Z",
    );
    expect(trainingClass.location).toBe("北京东院区");
    expect(trainingClass.contactName).toBe("教务老师");
    expect(trainingClass.contactPhone).toBe("010-88888888");
    expect(trainingClass.checkinNotice).toBe("请提前完成报到。");
    expect(trainingClass.status).toBe("READY_TO_OPEN");
    expect(logs).toBe(0);
  });

  it("sends simulated SMS and records notification logs", async () => {
    const result = await sendClassNotification(prisma, {
      classId,
      sentBy: "admin",
      includeWaitlist: false,
      selectedEnrollmentIds: [],
      startTime: "2026-07-01 09:00",
      checkinTime: "2026-06-30 14:00",
      location: "北京",
      contactName: "招生办公室",
      contactPhone: "010-00000000",
      note: "请携带身份证。",
    });

    expect(result).toEqual({ sent: 1, failed: 0 });
    const log = await prisma.notificationLog.findFirstOrThrow({
      where: { classId },
    });
    expect(log.channel).toBe("SIMULATED_SMS");
    expect(log.status).toBe("SENT");
    expect(log.content).toContain("2026-07-01 09:00");
    expect(log.content).toContain("/notice/");
    const enrollment = await prisma.enrollment.findFirstOrThrow({
      where: { classId },
    });
    expect(enrollment.notificationStatus).toBe("SENT");
    const trainingClass = await prisma.trainingClass.findUniqueOrThrow({
      where: { id: classId },
    });
    expect(trainingClass.status).toBe("NOTIFIED");
  });

  it("rejects notification sends before a class is ready to open", async () => {
    await prisma.trainingClass.update({
      where: { id: classId },
      data: { status: "PUBLISHED" },
    });

    await expect(
      sendClassNotification(prisma, {
        classId,
        sentBy: "admin",
        includeWaitlist: false,
        selectedEnrollmentIds: [],
        startTime: "2026-07-01 09:00",
        checkinTime: "2026-06-30 14:00",
        location: "北京",
        contactName: "招生办公室",
        contactPhone: "010-00000000",
        note: "请携带身份证。",
      }),
    ).rejects.toThrow("班次尚未达到开班通知条件");
  });

  it("rejects invalid notification dates before saving or sending", async () => {
    await expect(
      saveClassNotificationInfo(prisma, {
        classId,
        startTime: "2026-02-31 09:00",
        checkinTime: "2026-06-30 14:00",
        location: "北京",
        contactName: "招生办公室",
        contactPhone: "010-00000000",
        note: "请携带身份证。",
      }),
    ).rejects.toThrow("开班时间格式应为 YYYY-MM-DD HH:mm");

    const trainingClass = await prisma.trainingClass.findUniqueOrThrow({
      where: { id: classId },
    });
    const logs = await prisma.notificationLog.count({ where: { classId } });

    expect(trainingClass.plannedStartTime?.toISOString()).toBe(
      "2026-07-01T01:00:00.000Z",
    );
    expect(logs).toBe(0);
  });
});
