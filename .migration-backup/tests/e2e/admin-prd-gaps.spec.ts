import { PrismaClient } from "@prisma/client";
import { expect, test } from "@playwright/test";
import bcrypt from "bcryptjs";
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

test("admin dashboard, account management, and QR management cover PRD operations", async ({
  page,
}) => {
  await expect(page.getByRole("heading", { name: "数据看板" })).toBeVisible();
  await expect(page.getByText("已发布班次")).toBeVisible();
  await expect(page.getByText("通知成功率")).toBeVisible();

  await page.getByRole("link", { name: "管理员账号" }).click();
  await page.getByLabel("登录账号").fill("operator");
  await page.getByLabel("显示名称").fill("招生管理员");
  await page.getByLabel("初始密码").fill("Passw0rd!");
  await page.getByRole("button", { name: "创建管理员" }).click();
  await expect(page.getByText("管理员账号已创建。")).toBeVisible();
  const operatorRow = page.locator("tr").filter({ hasText: "operator" });
  await expect(operatorRow.getByText("已启用")).toBeVisible();
  await operatorRow.getByRole("button", { name: "禁用" }).click();
  await expect(page.getByText("管理员账号状态已更新。")).toBeVisible();
  await expect(operatorRow.getByText("已禁用")).toBeVisible();

  await page.goto("/admin/qrcodes");
  await expect(
    page.getByRole("heading", { name: "二维码", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("总报名入口", { exact: true })).toBeVisible();
  await expect(page.getByText("详情页二维码").first()).toBeVisible();
  await expect(page.getByText("报名页二维码").first()).toBeVisible();
});

test("admin can manage enrollment detail and send a single notification", async ({
  page,
}) => {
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
      name: "详情学员",
      gender: "女",
      organization: "测试单位",
      position: "处长",
      ethnicity: "汉族",
      mobile: "13400134002",
      status: "FORMAL",
    },
  });

  await page.goto(`/admin/classes/${trainingClass.id}/enrollments`);
  await Promise.all([
    page.waitForURL(/\/admin\/classes\/.+\/enrollments\/.+$/),
    page.getByRole("link", { name: "详情" }).click(),
  ]);
  await expect(page.getByRole("heading", { name: "学员详情" })).toBeVisible();
  await page.getByLabel("姓名").fill("详情学员改");
  await page.getByRole("button", { name: "保存学员信息" }).click();
  await expect(page.getByText("学员报名信息已保存。")).toBeVisible();
  await expect(page.getByLabel("姓名")).toHaveValue("详情学员改");

  await page.getByRole("button", { name: "单独发送通知" }).click();
  await expect(page.getByText("已单独发送通知 1 条，失败 0 条。")).toBeVisible();
  await expect
    .poll(async () =>
      prisma.notificationLog.count({
        where: { classId: trainingClass.id, mobile: "13400134002" },
      }),
    )
    .toBe(1);

  await page.getByRole("button", { name: "删除该报名记录" }).click();
  await expect(page.getByText("错误报名记录已删除。")).toBeVisible();
  await expect(page.getByText("详情学员改")).toHaveCount(0);
});

test("non-super admins cannot view account management", async ({ page }) => {
  await prisma.adminUser.create({
    data: {
      username: "operator",
      passwordHash: await bcrypt.hash("Passw0rd!", 12),
      role: "ADMIN",
      displayName: "招生管理员",
      enabled: true,
    },
  });

  await page.context().clearCookies();
  await page.goto("/admin/login");
  await page.getByLabel("账号").fill("operator");
  await page.getByLabel("密码").fill("Passw0rd!");
  await Promise.all([
    page.waitForURL(/\/admin$/),
    page.getByRole("button", { name: "登录" }).click(),
  ]);

  await page.goto("/admin/accounts");
  await expect(
    page.getByRole("heading", { name: "仅超级管理员可管理账号" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "新建账号" })).toHaveCount(0);
  await expect(page.getByText("operator")).toHaveCount(0);
});
