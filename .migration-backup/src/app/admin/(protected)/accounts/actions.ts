"use server";

import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  createAdminUser,
  setAdminUserEnabled,
} from "@/server/admin-users";
import { writeOperationLog } from "@/server/operation-log";

function formString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

async function requireSuperAdmin() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  if (session.role !== "SUPER_ADMIN") {
    redirect("/admin/accounts?error=仅超级管理员可管理账号");
  }
  return session;
}

export async function createAdminUserAction(formData: FormData) {
  const session = await requireSuperAdmin();
  let errorMessage = "";
  try {
    const created = await createAdminUser(prisma, {
      username: formString(formData, "username"),
      password: formString(formData, "password"),
      role: formString(formData, "role") || "ADMIN",
      displayName: formString(formData, "displayName"),
      enabled: formData.get("enabled") === "on",
    });
    await writeOperationLog(prisma, {
      adminUserId: session.userId,
      action: "CREATE_ADMIN_USER",
      targetType: "AdminUser",
      targetId: created.id,
      summary: `新建管理员账号：${created.username}`,
    });
  } catch (error) {
    errorMessage =
      error instanceof Error ? error.message : "管理员账号创建失败";
  }

  if (errorMessage) {
    redirect(`/admin/accounts?error=${encodeURIComponent(errorMessage)}`);
  }
  redirect("/admin/accounts?created=1");
}

export async function setAdminUserEnabledAction(
  userId: string,
  enabled: boolean,
) {
  const session = await requireSuperAdmin();
  if (session.userId === userId && !enabled) {
    redirect("/admin/accounts?error=不能禁用当前登录账号");
  }

  const updated = await setAdminUserEnabled(prisma, userId, enabled);
  await writeOperationLog(prisma, {
    adminUserId: session.userId,
    action: enabled ? "ENABLE_ADMIN_USER" : "DISABLE_ADMIN_USER",
    targetType: "AdminUser",
    targetId: updated.id,
    summary: `${enabled ? "启用" : "禁用"}管理员账号：${updated.username}`,
  });
  redirect("/admin/accounts?updated=1");
}
