import { expect, test } from "@playwright/test";

test.setTimeout(60_000);

test.beforeEach(async ({ page }) => {
  const response = await page.request.post("/api/test/reset");
  expect(response.ok()).toBeTruthy();
});

test.describe("public registration", () => {
  test("user can browse classes, register, and see success", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "2026年度自主策划培训班次报名系统" }),
    ).toBeVisible();
    await page.getByPlaceholder("搜索班次名称、主题...").fill("文旅融合");
    await page.getByRole("button", { name: "搜索" }).click();
    await page.getByRole("link", { name: /查看详情/ }).first().click();
    await expect(page.getByRole("heading", { name: /文旅融合/ })).toBeVisible();
    await Promise.all([
      page.waitForURL(/\/classes\/[^/]+\/register$/),
      page.getByRole("link", { name: "立即报名" }).click(),
    ]);
    await expect(page.getByLabel("姓名")).toBeVisible();
    await page.getByLabel("姓名").fill("赵六");
    await page.getByLabel("男").check();
    await page.getByLabel("单位").fill("江苏省文化馆");
    await page.getByLabel("职务").fill("馆员");
    await page.getByLabel("民族").selectOption("汉族");
    await page.getByLabel("手机").fill("13600136000");
    await page.getByLabel(/我已阅读并同意/).check();
    await Promise.all([
      page.waitForURL(/\/enrollments\/[^/]+\/success$/),
      page.getByRole("button", { name: "提交报名" }).click(),
    ]);
    await expect(page.getByText("您的培训报名信息已成功提交")).toBeVisible();
  });

  test("form shows required-field and mobile validation errors", async ({ page }) => {
    await page.goto("/");
    await Promise.all([
      page.waitForURL(/\/classes\/[^/]+\/register$/),
      page.getByRole("link", { name: /立即报名/ }).first().click(),
    ]);
    await expect(page.getByLabel("姓名")).toBeVisible();
    await page.getByRole("button", { name: "提交报名" }).click();
    await expect(page.getByText("请输入2至20个字符的姓名")).toBeVisible();
    await page.getByLabel("姓名").fill("赵六");
    await page.getByLabel("男").check();
    await page.getByLabel("单位").fill("江苏省文化馆");
    await page.getByLabel("职务").fill("馆员");
    await page.getByLabel("民族").selectOption("汉族");
    await page.getByLabel("手机").fill("12345");
    await page.getByLabel(/我已阅读并同意/).check();
    await page.getByRole("button", { name: "提交报名" }).click();
    await expect(page.getByText("请输入有效的中国大陆手机号")).toBeVisible();
  });

  test("duplicate registration is blocked", async ({ page }) => {
    await page.goto("/");
    await Promise.all([
      page.waitForURL(/\/classes\/[^/]+\/register$/),
      page.getByRole("link", { name: /立即报名/ }).first().click(),
    ]);
    await expect(page.getByLabel("姓名")).toBeVisible();
    await page.getByLabel("姓名").fill("钱七");
    await page.getByLabel("女").check();
    await page.getByLabel("单位").fill("湖北省文旅厅");
    await page.getByLabel("职务").fill("主任");
    await page.getByLabel("民族").selectOption("汉族");
    await page.getByLabel("手机").fill("13700137000");
    await page.getByLabel(/我已阅读并同意/).check();
    await Promise.all([
      page.waitForURL(/\/enrollments\/[^/]+\/success$/),
      page.getByRole("button", { name: "提交报名" }).click(),
    ]);
    await expect(page.getByText("您的培训报名信息已成功提交")).toBeVisible();

    await page.goto("/");
    await Promise.all([
      page.waitForURL(/\/classes\/[^/]+\/register$/),
      page.getByRole("link", { name: /立即报名/ }).first().click(),
    ]);
    await expect(page.getByLabel("姓名")).toBeVisible();
    await page.getByLabel("姓名").fill("钱七");
    await page.getByLabel("女").check();
    await page.getByLabel("单位").fill("湖北省文旅厅");
    await page.getByLabel("职务").fill("主任");
    await page.getByLabel("民族").selectOption("汉族");
    await page.getByLabel("手机").fill("13700137000");
    await page.getByLabel(/我已阅读并同意/).check();
    await page.getByRole("button", { name: "提交报名" }).click();
    await expect(page.getByText("您已报名该班次，请勿重复提交。")).toBeVisible();
  });
});
