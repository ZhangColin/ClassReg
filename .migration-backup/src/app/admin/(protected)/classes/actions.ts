"use server";

import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  createTrainingClass,
  updateEnrollmentStatus,
  updateTrainingClass,
} from "@/server/classes";
import {
  deleteEnrollmentRecord,
  sendSingleEnrollmentNotification,
  updateEnrollmentInfo,
} from "@/server/enrollment-admin";
import { writeOperationLog } from "@/server/operation-log";

function requiredString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function classInputFromForm(formData: FormData) {
  return {
    name: requiredString(formData, "name"),
    category: requiredString(formData, "category"),
    theme: requiredString(formData, "theme"),
    targetAudience: requiredString(formData, "targetAudience"),
    description: requiredString(formData, "description"),
    courseDirection: requiredString(formData, "courseDirection"),
    enrollmentStartTime: requiredString(formData, "enrollmentStartTime"),
    enrollmentEndTime: requiredString(formData, "enrollmentEndTime"),
    minOpenCount: requiredString(formData, "minOpenCount"),
    maxFormalCount: requiredString(formData, "maxFormalCount"),
    waitlistEnabled: formData.get("waitlistEnabled") === "on",
    contactName: requiredString(formData, "contactName"),
    contactPhone: requiredString(formData, "contactPhone"),
    plannedStartTime: requiredString(formData, "plannedStartTime"),
    checkinTime: requiredString(formData, "checkinTime"),
    location: requiredString(formData, "location"),
    durationDays: requiredString(formData, "durationDays"),
    fee: requiredString(formData, "fee"),
    checkinNotice: requiredString(formData, "checkinNotice"),
    attachmentUrl: requiredString(formData, "attachmentUrl"),
    status: requiredString(formData, "status") || "DRAFT",
  };
}

async function requireAdmin() {
  const session = await getCurrentSession();
  if (!session) redirect("/admin/login");
  return session;
}

export async function createClassAction(formData: FormData) {
  const session = await requireAdmin();
  const created = await createTrainingClass(prisma, classInputFromForm(formData));
  await writeOperationLog(prisma, {
    adminUserId: session.userId,
    action: "CREATE_CLASS",
    targetType: "TrainingClass",
    targetId: created.id,
    summary: `新建班次：${created.name}`,
  });
  redirect("/admin/classes");
}

export async function updateClassAction(id: string, formData: FormData) {
  const session = await requireAdmin();
  const updated = await updateTrainingClass(prisma, id, classInputFromForm(formData));
  await writeOperationLog(prisma, {
    adminUserId: session.userId,
    action: "UPDATE_CLASS",
    targetType: "TrainingClass",
    targetId: updated.id,
    summary: `编辑班次：${updated.name}`,
  });
  redirect("/admin/classes");
}

export async function updateEnrollmentStatusAction(
  classId: string,
  enrollmentId: string,
  formData: FormData,
) {
  const session = await requireAdmin();
  const status = requiredString(formData, "status");
  if (!["FORMAL", "WAITLIST", "CANCELED"].includes(status)) {
    throw new Error("无效的报名状态");
  }

  const updated = await updateEnrollmentStatus(prisma, enrollmentId, status, {
    expectedClassId: classId,
  });
  await writeOperationLog(prisma, {
    adminUserId: session.userId,
    action: "UPDATE_ENROLLMENT_STATUS",
    targetType: "Enrollment",
    targetId: updated.id,
    summary: `更新学员 ${updated.name} 状态为 ${status}`,
  });
  redirect(`/admin/classes/${classId}/enrollments`);
}

export async function updateEnrollmentInfoAction(
  classId: string,
  enrollmentId: string,
  formData: FormData,
) {
  const session = await requireAdmin();
  let errorMessage = "";
  let updatedName = "";

  try {
    const updated = await updateEnrollmentInfo(prisma, classId, enrollmentId, {
      name: requiredString(formData, "name"),
      gender: requiredString(formData, "gender"),
      organization: requiredString(formData, "organization"),
      position: requiredString(formData, "position"),
      ethnicity: requiredString(formData, "ethnicity"),
      mobile: requiredString(formData, "mobile"),
    });
    updatedName = updated.name;
    await writeOperationLog(prisma, {
      adminUserId: session.userId,
      action: "UPDATE_ENROLLMENT_INFO",
      targetType: "Enrollment",
      targetId: updated.id,
      summary: `修改学员报名信息：${updated.name}`,
    });
  } catch (error) {
    errorMessage =
      error instanceof Error ? error.message : "学员报名信息保存失败";
  }

  if (errorMessage) {
    redirect(
      `/admin/classes/${classId}/enrollments/${enrollmentId}?error=${encodeURIComponent(
        errorMessage,
      )}`,
    );
  }
  redirect(
    `/admin/classes/${classId}/enrollments/${enrollmentId}?saved=1&name=${encodeURIComponent(
      updatedName,
    )}`,
  );
}

export async function deleteEnrollmentRecordAction(
  classId: string,
  enrollmentId: string,
) {
  const session = await requireAdmin();
  const deleted = await deleteEnrollmentRecord(prisma, classId, enrollmentId);
  await writeOperationLog(prisma, {
    adminUserId: session.userId,
    action: "DELETE_ENROLLMENT",
    targetType: "Enrollment",
    targetId: deleted.id,
    summary: `删除错误报名记录：${deleted.name}`,
  });
  redirect(`/admin/classes/${classId}/enrollments?deleted=1`);
}

export async function sendSingleEnrollmentNotificationAction(
  classId: string,
  enrollmentId: string,
) {
  const session = await requireAdmin();
  let errorMessage = "";
  let result: { sent: number; failed: number } | null = null;

  try {
    result = await sendSingleEnrollmentNotification(prisma, {
      classId,
      enrollmentId,
      sentBy: session.userId,
    });
    await writeOperationLog(prisma, {
      adminUserId: session.userId,
      action: "SEND_SINGLE_ENROLLMENT_NOTIFICATION",
      targetType: "Enrollment",
      targetId: enrollmentId,
      summary: `单独发送开班通知：成功 ${result.sent} 条，失败 ${result.failed} 条`,
    });
  } catch (error) {
    errorMessage =
      error instanceof Error ? error.message : "单独通知发送失败";
  }

  if (errorMessage) {
    redirect(
      `/admin/classes/${classId}/enrollments/${enrollmentId}?error=${encodeURIComponent(
        errorMessage,
      )}`,
    );
  }
  redirect(
    `/admin/classes/${classId}/enrollments/${enrollmentId}?sent=${
      result?.sent ?? 0
    }&failed=${result?.failed ?? 0}`,
  );
}
