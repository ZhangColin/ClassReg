import type { PrismaClient } from "@prisma/client";

export function writeOperationLog(
  prisma: PrismaClient,
  input: {
    adminUserId?: string | null;
    action: string;
    targetType: string;
    targetId?: string | null;
    summary: string;
    ip?: string | null;
  },
) {
  return prisma.operationLog.create({
    data: {
      adminUserId: input.adminUserId ?? null,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      summary: input.summary,
      ip: input.ip ?? null,
    },
  });
}
