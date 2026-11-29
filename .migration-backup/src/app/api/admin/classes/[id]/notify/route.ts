import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/request";
import {
  saveClassNotificationInfo,
  sendClassNotification,
} from "@/server/notifications";
import { writeOperationLog } from "@/server/operation-log";

type NotifyRouteProps = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, { params }: NotifyRouteProps) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ message: "未登录" }, { status: 401 });
  }

  const { id } = await params;
  const formData = await request.formData();
  const intent = getFormString(formData, "intent") || "send";

  if (intent === "save") {
    try {
      await saveClassNotificationInfo(
        prisma,
        buildClassNotificationInfoInput(id, formData),
      );
      await writeOperationLog(prisma, {
        adminUserId: session.userId,
        action: "SAVE_CLASS_NOTIFICATION_INFO",
        targetType: "TrainingClass",
        targetId: id,
        summary: "保存开班信息",
        ip: getClientIp(request),
      });
      return redirectToNotification(id, { saved: "1" });
    } catch (error) {
      return redirectToNotification(id, {
        error: error instanceof Error ? error.message : "开班信息保存失败",
      });
    }
  }

  if (formData.get("confirmed") !== "yes") {
    return redirectToNotification(id, { error: "请先确认通知内容" });
  }

  try {
    const result = await sendClassNotification(prisma, {
      sentBy: session.userId,
      includeWaitlist: formData.get("includeWaitlist") === "on",
      selectedEnrollmentIds: formData
        .getAll("selectedEnrollmentIds")
        .map((value) => String(value)),
      ...buildClassNotificationInfoInput(id, formData),
    });
    await writeOperationLog(prisma, {
      adminUserId: session.userId,
      action: "SEND_CLASS_NOTIFICATION",
      targetType: "TrainingClass",
      targetId: id,
      summary: `发送开班通知：成功 ${result.sent} 条，失败 ${result.failed} 条`,
      ip: getClientIp(request),
    });
    return redirectToNotification(id, {
      sent: String(result.sent),
      failed: String(result.failed),
    });
  } catch (error) {
    return redirectToNotification(id, {
      error: error instanceof Error ? error.message : "通知发送失败",
    });
  }
}

function getFormString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function buildClassNotificationInfoInput(classId: string, formData: FormData) {
  return {
    classId,
    startTime: getFormString(formData, "startTime"),
    checkinTime: getFormString(formData, "checkinTime"),
    location: getFormString(formData, "location"),
    contactName: getFormString(formData, "contactName"),
    contactPhone: getFormString(formData, "contactPhone"),
    note: getFormString(formData, "note"),
  };
}

function redirectToNotification(id: string, params: Record<string, string>) {
  const searchParams = new URLSearchParams(params);
  return new NextResponse(null, {
    status: 303,
    headers: {
      Location: `/admin/classes/${id}/notification?${searchParams.toString()}`,
    },
  });
}
