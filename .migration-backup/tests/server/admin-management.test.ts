import { PrismaClient } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { seedDatabase } from "../../prisma/seed";
import { CLASS_CATEGORIES } from "@/domain/constants";
import {
  createTrainingClass,
  listClassEnrollments,
  updateEnrollmentStatus,
  updateTrainingClass,
} from "@/server/classes";
import { resetTestDb } from "../helpers/test-db";

let prisma: PrismaClient;

beforeEach(async () => {
  prisma = await resetTestDb();
  await seedDatabase(prisma);
});

afterEach(async () => {
  await prisma.$disconnect();
});

describe("admin management services", () => {
  it("rejects invalid class management input", async () => {
    await expect(
      createTrainingClass(prisma, {
        name: "",
        category: "未知类型",
        theme: "测试主题",
        targetAudience: "测试对象",
        description: "测试简介",
        courseDirection: "测试课程方向",
        contactName: "招生办公室",
        contactPhone: "010-00000000",
        status: "NOT_A_STATUS",
      }),
    ).rejects.toThrow("班次信息校验失败");
  });

  it("creates a draft class with default capacity fields", async () => {
    const created = await createTrainingClass(prisma, {
      name: "测试培训班",
      category: "专题培训",
      theme: "测试主题",
      targetAudience: "测试对象",
      description: "测试简介",
      courseDirection: "测试课程方向",
      contactName: "招生办公室",
      contactPhone: "010-00000000",
      status: "DRAFT",
    });
    expect(created.minOpenCount).toBe(40);
    expect(created.maxFormalCount).toBe(40);
    expect(created.waitlistEnabled).toBe(true);
  });

  it("creates and updates PRD advanced class fields", async () => {
    const created = await createTrainingClass(prisma, {
      name: "Advanced field class",
      category: CLASS_CATEGORIES[1],
      theme: "Advanced theme",
      targetAudience: "Target audience",
      description: "Description",
      courseDirection: "Course direction",
      enrollmentStartTime: "2026-07-01 09:00",
      enrollmentEndTime: "2026-07-10 18:00",
      minOpenCount: "30",
      maxFormalCount: "60",
      waitlistEnabled: false,
      plannedStartTime: "2026-08-01 09:00",
      checkinTime: "2026-07-31 14:00",
      location: "Beijing East Campus",
      durationDays: "5",
      fee: "Free",
      checkinNotice: "Bring ID card",
      attachmentUrl: "https://example.test/attachment.pdf",
      contactName: "Admissions Office",
      contactPhone: "010-00000000",
      status: "DRAFT",
    });

    expect(created.enrollmentStartTime?.toISOString()).toBe(
      "2026-07-01T01:00:00.000Z",
    );
    expect(created.enrollmentEndTime?.toISOString()).toBe(
      "2026-07-10T10:00:00.000Z",
    );
    expect(created.minOpenCount).toBe(30);
    expect(created.maxFormalCount).toBe(60);
    expect(created.waitlistEnabled).toBe(false);
    expect(created.plannedStartTime?.toISOString()).toBe(
      "2026-08-01T01:00:00.000Z",
    );
    expect(created.checkinTime?.toISOString()).toBe(
      "2026-07-31T06:00:00.000Z",
    );
    expect(created.location).toBe("Beijing East Campus");
    expect(created.durationDays).toBe(5);
    expect(created.fee).toBe("Free");
    expect(created.checkinNotice).toBe("Bring ID card");
    expect(created.attachmentUrl).toBe("https://example.test/attachment.pdf");

    const updated = await updateTrainingClass(prisma, created.id, {
      name: "Advanced field class",
      category: CLASS_CATEGORIES[1],
      theme: "Advanced theme",
      targetAudience: "Target audience",
      description: "Description",
      courseDirection: "Course direction",
      enrollmentStartTime: "",
      enrollmentEndTime: "",
      minOpenCount: 40,
      maxFormalCount: 40,
      waitlistEnabled: true,
      plannedStartTime: "",
      checkinTime: "",
      location: "",
      durationDays: "",
      fee: "",
      checkinNotice: "",
      attachmentUrl: "",
      contactName: "Admissions Office",
      contactPhone: "010-00000000",
      status: "PUBLISHED",
    });

    expect(updated.status).toBe("PUBLISHED");
    expect(updated.enrollmentStartTime).toBeNull();
    expect(updated.plannedStartTime).toBeNull();
    expect(updated.location).toBeNull();
    expect(updated.durationDays).toBeNull();
    expect(updated.waitlistEnabled).toBe(true);
  });

  it("can cancel an enrollment and refresh counts", async () => {
    const trainingClass = await prisma.trainingClass.findFirstOrThrow();
    const enrollment = await prisma.enrollment.create({
      data: {
        classId: trainingClass.id,
        className: trainingClass.name,
        name: "孙八",
        gender: "男",
        organization: "测试单位",
        position: "测试职务",
        ethnicity: "汉族",
        mobile: "13500135000",
        status: "FORMAL",
      },
    });
    await prisma.trainingClass.update({
      where: { id: trainingClass.id },
      data: { currentFormalCount: 1 },
    });

    await updateEnrollmentStatus(prisma, enrollment.id, "CANCELED");

    const updatedClass = await prisma.trainingClass.findUniqueOrThrow({
      where: { id: trainingClass.id },
    });
    expect(updatedClass.currentFormalCount).toBe(0);
    expect(
      (await prisma.enrollment.findUniqueOrThrow({ where: { id: enrollment.id } }))
        .status,
    ).toBe("CANCELED");
  });

  it("rejects enrollment status updates for the wrong class", async () => {
    const [firstClass, secondClass] = await prisma.trainingClass.findMany({
      take: 2,
      orderBy: { createdAt: "asc" },
    });
    const enrollment = await prisma.enrollment.create({
      data: {
        classId: firstClass.id,
        className: firstClass.name,
        name: "周九",
        gender: "男",
        organization: "测试单位",
        position: "测试职务",
        ethnicity: "汉族",
        mobile: "13500135001",
        status: "FORMAL",
      },
    });

    await expect(
      updateEnrollmentStatus(prisma, enrollment.id, "WAITLIST", {
        expectedClassId: secondClass.id,
      }),
    ).rejects.toThrow("报名记录不属于当前班次");
  });

  it("rejects promotion to formal enrollment when the class is full", async () => {
    const trainingClass = await prisma.trainingClass.findFirstOrThrow();
    await prisma.trainingClass.update({
      where: { id: trainingClass.id },
      data: { maxFormalCount: 1, currentFormalCount: 1 },
    });
    await prisma.enrollment.create({
      data: {
        classId: trainingClass.id,
        className: trainingClass.name,
        name: "已报名学员",
        gender: "男",
        organization: "测试单位",
        position: "测试职务",
        ethnicity: "汉族",
        mobile: "13500135002",
        status: "FORMAL",
      },
    });
    const waitlisted = await prisma.enrollment.create({
      data: {
        classId: trainingClass.id,
        className: trainingClass.name,
        name: "候补学员",
        gender: "女",
        organization: "测试单位",
        position: "测试职务",
        ethnicity: "汉族",
        mobile: "13500135003",
        status: "WAITLIST",
      },
    });

    await expect(
      updateEnrollmentStatus(prisma, waitlisted.id, "FORMAL", {
        expectedClassId: trainingClass.id,
      }),
    ).rejects.toThrow("正式名额已满");

    const unchanged = await prisma.enrollment.findUniqueOrThrow({
      where: { id: waitlisted.id },
    });
    expect(unchanged.status).toBe("WAITLIST");
  });

  it("lists class enrollments with summary counts and filters", async () => {
    const trainingClass = await prisma.trainingClass.findFirstOrThrow();
    await prisma.enrollment.createMany({
      data: [
        {
          classId: trainingClass.id,
          className: trainingClass.name,
          name: "李建国",
          gender: "男",
          organization: "省文化和旅游厅",
          position: "处长",
          ethnicity: "汉族",
          mobile: "13800138000",
          status: "FORMAL",
        },
        {
          classId: trainingClass.id,
          className: trainingClass.name,
          name: "王芳",
          gender: "女",
          organization: "市文旅局",
          position: "副局长",
          ethnicity: "回族",
          mobile: "13900139000",
          status: "WAITLIST",
        },
      ],
    });

    const result = await listClassEnrollments(prisma, trainingClass.id, {
      status: "FORMAL",
      keyword: "文化",
    });

    expect(result.trainingClass.name).toBe(trainingClass.name);
    expect(result.summary).toEqual({ total: 2, formal: 1, waitlist: 1 });
    expect(result.enrollments).toHaveLength(1);
    expect(result.enrollments[0].name).toBe("李建国");
  });
});
