import { PrismaClient } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  authenticateAdmin,
  createAdminUser,
  listAdminUsers,
  setAdminUserEnabled,
} from "@/server/admin-users";
import { resetTestDb } from "../helpers/test-db";

let prisma: PrismaClient;

beforeEach(async () => {
  prisma = await resetTestDb();
});

afterEach(async () => {
  await prisma.$disconnect();
});

describe("admin user management", () => {
  it("creates, lists, authenticates, and disables admin accounts", async () => {
    const created = await createAdminUser(prisma, {
      username: "operator",
      password: "Passw0rd!",
      role: "ADMIN",
      displayName: "教务管理员",
      enabled: true,
    });

    expect(created.passwordHash).not.toBe("Passw0rd!");
    expect(await authenticateAdmin(prisma, "operator", "Passw0rd!")).toMatchObject({
      id: created.id,
      username: "operator",
    });

    const users = await listAdminUsers(prisma);
    expect(users.map((user) => user.username)).toEqual(["operator"]);

    await setAdminUserEnabled(prisma, created.id, false);
    expect(await authenticateAdmin(prisma, "operator", "Passw0rd!")).toBeNull();
  });

  it("rejects invalid or duplicate admin accounts", async () => {
    await expect(
      createAdminUser(prisma, {
        username: "",
        password: "short",
        role: "ADMIN",
        displayName: "教务管理员",
      }),
    ).rejects.toThrow("管理员账号信息校验失败");

    await createAdminUser(prisma, {
      username: "operator",
      password: "Passw0rd!",
      role: "ADMIN",
      displayName: "教务管理员",
    });

    await expect(
      createAdminUser(prisma, {
        username: "operator",
        password: "Passw0rd!",
        role: "ADMIN",
        displayName: "另一位管理员",
      }),
    ).rejects.toThrow("管理员账号已存在");
  });
});
