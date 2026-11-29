import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import { getEnv } from "../../src/lib/env";

process.env.DATABASE_URL ??= getEnv().databaseUrl;
const prisma = new PrismaClient();

test.setTimeout(60_000);

test.afterAll(async () => {
  await prisma.$disconnect();
});

test.beforeEach(async ({ page }) => {
  const response = await page.request.post("/api/test/reset");
  expect(response.ok()).toBeTruthy();
  await page.goto("/admin/login");
  await page.getByLabel("账号").fill("admin");
  await page.getByLabel("密码").fill("ChangeMe123!");
  await Promise.all([
    page.waitForURL(/\/admin$/),
    page.getByRole("button", { name: "登录" }).click(),
  ]);
});

test("admin can send class notifications and inspect logs", async ({ page }) => {
  const trainingClass = await prisma.trainingClass.findFirstOrThrow();
  await prisma.trainingClass.update({
    where: { id: trainingClass.id },
    data: {
      status: "READY_TO_OPEN",
      currentFormalCount: 1,
      plannedStartTime: new Date("2026-07-01T09:00:00+08:00"),
      checkinTime: new Date("2026-06-30T14:00:00+08:00"),
      location: "北京教学楼",
      checkinNotice: "请携带身份证。",
    },
  });
  await prisma.enrollment.create({
    data: {
      classId: trainingClass.id,
      className: trainingClass.name,
      name: "通知学员",
      gender: "女",
      organization: "测试单位",
      position: "处长",
      ethnicity: "汉族",
      mobile: "13400134000",
      status: "FORMAL",
    },
  });

  await page.goto(`/admin/classes/${trainingClass.id}/notification`);
  await expect(page.getByRole("heading", { name: /开班通知/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "短信预览" })).toBeVisible();
  await page.getByRole("textbox", { name: "开班时间" }).fill("2026-07-01 09:00");
  await page.getByRole("textbox", { name: "报到时间" }).fill("2026-06-30 14:00");
  await page.getByRole("textbox", { name: "培训地点" }).fill("北京教学楼");
  await expect(page.getByText("2026-07-01 09:00")).toBeVisible();
  await expect(page.getByText("北京教学楼")).toBeVisible();
  await page.getByRole("textbox", { name: "联系人" }).fill("招生办公室");
  await page.getByRole("textbox", { name: "联系电话" }).fill("010-00000000");
  await page.getByLabel(/我已核对/).check();
  await page.getByRole("button", { name: "发送开班通知" }).click();

  await expect(page.getByText("已发送 1 条通知，失败 0 条。")).toBeVisible();
  await page.getByRole("link", { name: "通知记录" }).first().click();
  await expect(page.getByRole("heading", { name: "通知记录" })).toBeVisible();
  await expect(page.getByText("通知学员")).toBeVisible();
  await expect(page.getByText("SIMULATED_SMS")).toBeVisible();
  await expect(page.getByText("已发送")).toBeVisible();

  await page.getByRole("link", { name: "操作日志" }).first().click();
  await expect(page.getByRole("heading", { name: "操作日志" })).toBeVisible();
  await expect(page.getByText("SEND_CLASS_NOTIFICATION")).toBeVisible();
});

test("admin can save class notification info before sending messages", async ({
  page,
}) => {
  const trainingClass = await prisma.trainingClass.findFirstOrThrow();
  await prisma.trainingClass.update({
    where: { id: trainingClass.id },
    data: {
      status: "READY_TO_OPEN",
      currentFormalCount: 1,
      location: null,
      checkinNotice: null,
    },
  });
  await prisma.enrollment.create({
    data: {
      classId: trainingClass.id,
      className: trainingClass.name,
      name: "待通知学员",
      gender: "女",
      organization: "测试单位",
      position: "处长",
      ethnicity: "汉族",
      mobile: "13400134001",
      status: "FORMAL",
    },
  });

  await page.goto(`/admin/classes/${trainingClass.id}/notification`);
  await page
    .getByRole("textbox", { name: "开班时间" })
    .fill("2026-08-01 09:30");
  await page
    .getByRole("textbox", { name: "报到时间" })
    .fill("2026-07-31 15:00");
  await page.getByRole("textbox", { name: "培训地点" }).fill("北京东院区");
  await page.getByRole("textbox", { name: "联系人" }).fill("教务老师");
  await page.getByRole("textbox", { name: "联系电话" }).fill("010-88888888");
  await page.getByRole("button", { name: "保存开班信息" }).click();

  await expect(page.getByText("开班信息已保存。")).toBeVisible();

  const updated = await prisma.trainingClass.findUniqueOrThrow({
    where: { id: trainingClass.id },
  });
  const notificationLogs = await prisma.notificationLog.count({
    where: { classId: trainingClass.id },
  });
  const operationLogs = await prisma.operationLog.findMany({
    where: { targetId: trainingClass.id },
    orderBy: { createdAt: "asc" },
  });

  expect(updated.plannedStartTime?.toISOString()).toBe(
    "2026-08-01T01:30:00.000Z",
  );
  expect(updated.checkinTime?.toISOString()).toBe("2026-07-31T07:00:00.000Z");
  expect(updated.location).toBe("北京东院区");
  expect(updated.contactName).toBe("教务老师");
  expect(updated.contactPhone).toBe("010-88888888");
  expect(notificationLogs).toBe(0);
  expect(operationLogs.map((log) => log.action)).toContain(
    "SAVE_CLASS_NOTIFICATION_INFO",
  );
});
