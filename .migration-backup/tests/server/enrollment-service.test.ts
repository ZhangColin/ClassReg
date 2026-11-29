import { PrismaClient } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { seedDatabase } from "../../prisma/seed";
import { registerForClass } from "@/server/enrollments";
import { resetTestDb } from "../helpers/test-db";

let prisma: PrismaClient;
let classId: string;

beforeEach(async () => {
  prisma = await resetTestDb();
  await seedDatabase(prisma);
  classId = (await prisma.trainingClass.findFirstOrThrow()).id;
});

afterEach(async () => {
  await prisma.$disconnect();
});

function input(mobile: string) {
  return {
    classId,
    name: "王五",
    gender: "男",
    organization: "浙江省文化和旅游厅",
    position: "干部",
    ethnicity: "汉族",
    mobile,
    privacyAccepted: true,
    source: "test",
    deviceType: "desktop",
    ip: "127.0.0.1",
  };
}

describe("registerForClass", () => {
  it("creates a formal enrollment and updates class counts", async () => {
    const result = await registerForClass(prisma, input("13800138000"));
    expect(result.status).toBe("FORMAL");
    const updated = await prisma.trainingClass.findUniqueOrThrow({
      where: { id: classId },
    });
    expect(updated.currentFormalCount).toBe(1);
    expect(updated.currentWaitlistCount).toBe(0);
  });

  it("rejects duplicate mobile registration in the same class", async () => {
    await registerForClass(prisma, input("13800138000"));
    await expect(registerForClass(prisma, input("13800138000"))).rejects.toThrow(
      "您已报名该班次，请勿重复提交。",
    );
  });

  it("marks the class ready to open when the 40th formal enrollment is created", async () => {
    for (let index = 0; index < 40; index += 1) {
      await registerForClass(
        prisma,
        input(`13800138${String(index).padStart(3, "0")}`),
      );
    }
    const updated = await prisma.trainingClass.findUniqueOrThrow({
      where: { id: classId },
    });
    expect(updated.currentFormalCount).toBe(40);
    expect(updated.status).toBe("READY_TO_OPEN");
    const reminder = await prisma.adminReminder.findFirst({ where: { classId } });
    expect(reminder?.message).toContain("已达到成班人数");
  });

  it("puts the 41st valid registration on the waitlist", async () => {
    for (let index = 0; index < 41; index += 1) {
      await registerForClass(
        prisma,
        input(`13900139${String(index).padStart(3, "0")}`),
      );
    }
    const waitlist = await prisma.enrollment.findFirstOrThrow({
      where: { classId, mobile: "13900139040" },
    });
    expect(waitlist.status).toBe("WAITLIST");
  });
});
