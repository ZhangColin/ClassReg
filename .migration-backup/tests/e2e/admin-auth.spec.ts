import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const response = await page.request.post("/api/test/reset");
  expect(response.ok()).toBeTruthy();
});

test("admin can log in and see the dashboard shell", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("账号").fill("admin");
  await page.getByLabel("密码").fill("ChangeMe123!");
  await Promise.all([
    page.waitForURL(/\/admin$/),
    page.getByRole("button", { name: "登录" }).click(),
  ]);
  await expect(page.getByRole("heading", { name: "数据看板" })).toBeVisible();
});
