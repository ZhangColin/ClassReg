import { PrismaClient } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { seedDatabase } from "../../prisma/seed";
import { resetTestDb } from "../helpers/test-db";

let prisma: PrismaClient;

beforeEach(async () => {
  prisma = await resetTestDb();
});

afterEach(async () => {
  await prisma?.$disconnect();
});

describe("seedDatabase", () => {
  it("creates 17 published training classes across five categories", async () => {
    await seedDatabase(prisma);
    const classes = await prisma.trainingClass.findMany();
    expect(classes).toHaveLength(17);
    expect(new Set(classes.map((item) => item.category))).toEqual(
      new Set(["思想教育", "专题培训", "岗位培训", "业务培训", "综合培训"]),
    );
    expect(classes.every((item) => item.status === "PUBLISHED")).toBe(true);
    expect(
      classes.every(
        (item) => item.minOpenCount === 40 && item.maxFormalCount === 40,
      ),
    ).toBe(true);
  });

  it("creates an enabled super admin with a hashed password", async () => {
    await seedDatabase(prisma);
    const admin = await prisma.adminUser.findUnique({
      where: { username: "admin" },
    });
    expect(admin?.role).toBe("SUPER_ADMIN");
    expect(admin?.passwordHash).not.toBe("ChangeMe123!");
    expect(admin?.enabled).toBe(true);
  });
});
