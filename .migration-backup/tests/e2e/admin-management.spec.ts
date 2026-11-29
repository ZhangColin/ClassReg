import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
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
  await expect(page.getByRole("heading", { name: "数据看板" })).toBeVisible();
});

test("admin can create, edit, publish, and inspect a class", async ({ page }) => {
  await page.getByRole("link", { name: "班次管理" }).click();
  await page.getByRole("link", { name: "新建班次" }).click();
  await page.getByLabel("班次名称").fill("测试发布班次");
  await page.getByLabel("培训类型").selectOption("专题培训");
  await page.getByLabel("培训主题").fill("测试主题");
  await page.getByLabel("培训对象").fill("测试对象");
  await page.getByLabel("班次简介").fill("测试简介");
  await page.getByLabel("课程方向").fill("测试课程方向");
  await page.getByLabel("联系人").fill("招生办公室");
  await page.getByLabel("联系电话").fill("010-00000000");
  await page.getByLabel("班次状态").selectOption("PUBLISHED");
  await page.getByRole("button", { name: "保存班次" }).click();
  await expect(page.getByText("测试发布班次")).toBeVisible();
  await page.getByRole("link", { name: /编辑/ }).first().click();
  await page.getByLabel("培训主题").fill("更新后的主题");
  await page.getByRole("button", { name: "保存班次" }).click();
  await expect(page.getByText("更新后的主题")).toBeVisible();

  const classRow = page.locator("tr").filter({ hasText: "测试发布班次" });
  await Promise.all([
    page.waitForURL(/\/admin\/classes\/.+\/enrollments$/),
    classRow.getByRole("link", { name: "查看名单" }).click(),
  ]);
  await expect(
    page.getByRole("heading", { name: "测试发布班次 - 学员名单" }),
  ).toBeVisible();
  await expect(page.getByText("总报名数")).toBeVisible();
  await expect(page.getByText("正式人数")).toBeVisible();
  await expect(page.getByText("候补人数")).toBeVisible();
  await expect(page.getByRole("link", { name: "导出 Excel 名单" })).toHaveAttribute(
    "href",
    /\/api\/admin\/classes\/.+\/enrollments\/export/,
  );
  const exportHref = await page.getByRole("link", { name: "导出 Excel 名单" }).getAttribute("href");
  expect(exportHref).toBeTruthy();
  const exportResponse = await page.request.get(exportHref!);
  expect(exportResponse.ok()).toBeTruthy();
  expect(exportResponse.headers()["content-type"]).toContain("spreadsheetml.sheet");
  expect(decodeURIComponent(exportResponse.headers()["content-disposition"])).toContain(
    "报名名单.xlsx",
  );
  expect((await exportResponse.body()).byteLength).toBeGreaterThan(0);
  await expect
    .poll(async () =>
      prisma.operationLog.count({
        where: {
          action: "EXPORT_ENROLLMENTS",
          targetType: "TrainingClass",
          summary: { contains: "测试发布班次" },
        },
      }),
    )
    .toBe(1);
});
