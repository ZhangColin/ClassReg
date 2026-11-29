import { Prisma, type PrismaClient } from "@prisma/client";
import { z } from "zod";
import { hashPassword, verifyPassword } from "@/lib/auth";

type DbClient = PrismaClient | Prisma.TransactionClient;

export type AdminUserInput = {
  username: string;
  password: string;
  role: string;
  displayName: string;
  enabled?: boolean;
};

const adminUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(50)
    .regex(/^[A-Za-z0-9_.-]+$/),
  password: z.string().min(8).max(128),
  role: z.enum(["SUPER_ADMIN", "ADMIN"]),
  displayName: z.string().trim().min(1).max(50),
  enabled: z.boolean().default(true),
});

export async function authenticateAdmin(
  prisma: DbClient,
  username: string,
  password: string,
) {
  const admin = await prisma.adminUser.findUnique({ where: { username } });
  if (!admin || !admin.enabled) return null;
  const passwordMatches = await verifyPassword(password, admin.passwordHash);
  if (!passwordMatches) return null;
  return admin;
}

const SAFE_USER_SELECT = {
  id: true,
  username: true,
  displayName: true,
  role: true,
  enabled: true,
  createdAt: true,
  updatedAt: true,
} as const;

export function listAdminUsers(prisma: DbClient) {
  return prisma.adminUser.findMany({
    select: SAFE_USER_SELECT,
    orderBy: { createdAt: "asc" },
  });
}

export async function createAdminUser(
  prisma: DbClient,
  input: AdminUserInput,
) {
  const parsed = adminUserSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error("管理员账号信息校验失败");
  }

  try {
    return await prisma.adminUser.create({
      data: {
        username: parsed.data.username,
        passwordHash: await hashPassword(parsed.data.password),
        role: parsed.data.role,
        displayName: parsed.data.displayName,
        enabled: parsed.data.enabled,
      },
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new Error("管理员账号已存在");
    }
    throw error;
  }
}

export function setAdminUserEnabled(
  prisma: DbClient,
  id: string,
  enabled: boolean,
) {
  return prisma.adminUser.update({
    where: { id },
    data: { enabled },
  });
}
