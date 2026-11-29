import type { PrismaClient } from "@prisma/client";
import {
  buildNotificationContent,
  selectNotificationRecipients,
} from "@/domain/notification";
import { parseChinaDateTimeInput } from "@/lib/china-time";
import { getEnv } from "@/lib/env";
import { sendSms } from "./sms";

export type SendClassNotificationInput = {
  classId: string;
  sentBy: string;
  includeWaitlist: boolean;
  selectedEnrollmentIds: string[];
  startTime: string;
  checkinTime: string;
  location: string;
  contactName: string;
  contactPhone: string;
  note: string;
};

export type ClassNotificationInfoInput = {
  classId: string;
  startTime: string;
  checkinTime: string;
  location: string;
  contactName: string;
  contactPhone: string;
  note: string;
};

export async function saveClassNotificationInfo(
  prisma: PrismaClient,
  input: ClassNotificationInfoInput,
) {
  return prisma.trainingClass.update({
    where: { id: input.classId },
    data: buildClassNotificationInfoData(input),
  });
}

export async function sendClassNotification(
  prisma: PrismaClient,
  input: SendClassNotificationInput,
) {
  const notificationInfoData = buildClassNotificationInfoData(input);
  const trainingClass = await prisma.trainingClass.findUniqueOrThrow({
    where: { id: input.classId },
  });
  if (!["READY_TO_OPEN", "NOTIFIED"].includes(trainingClass.status)) {
    throw new Error("班次尚未达到开班通知条件");
  }

  await prisma.trainingClass.update({
    where: { id: input.classId },
    data: notificationInfoData,
  });

  const enrollments = await prisma.enrollment.findMany({
    where: {
      classId: input.classId,
      status: { in: input.includeWaitlist ? ["FORMAL", "WAITLIST"] : ["FORMAL"] },
    },
    orderBy: { createdAt: "asc" },
  });
  const recipients = selectNotificationRecipients(enrollments, {
    includeWaitlist: input.includeWaitlist,
    selectedIds:
      input.selectedEnrollmentIds.length > 0
        ? input.selectedEnrollmentIds
        : undefined,
  });

  const env = getEnv();
  let sent = 0;
  let failed = 0;

  for (const enrollment of recipients) {
    const content = buildNotificationContent({
      className: trainingClass.name,
      startTime: input.startTime,
      checkinTime: input.checkinTime,
      location: notificationInfoData.location,
      detailUrl: `${env.appBaseUrl}/notice/${enrollment.noticeToken}`,
      contactName: notificationInfoData.contactName,
      contactPhone: notificationInfoData.contactPhone,
      note: notificationInfoData.checkinNotice,
    });
    const result = await sendSms({
      mobile: enrollment.mobile,
      content,
    }).catch((error) => ({
      ok: false as const,
      channel: "SMS",
      failReason:
        error instanceof Error ? error.message : "短信服务异常",
    }));
    const status = result.ok ? "SENT" : "FAILED";

    await prisma.notificationLog.create({
      data: {
        classId: input.classId,
        enrollmentId: enrollment.id,
        mobile: enrollment.mobile,
        content,
        channel: result.channel,
        status,
        failReason: result.ok ? null : result.failReason,
        sentBy: input.sentBy,
      },
    });
    await prisma.enrollment.update({
      where: { id: enrollment.id },
      data: { notificationStatus: status },
    });

    if (result.ok) sent += 1;
    else failed += 1;
  }

  if (sent > 0) {
    await prisma.trainingClass.update({
      where: { id: input.classId },
      data: { status: "NOTIFIED" },
    });
  }

  return { sent, failed };
}

function buildClassNotificationInfoData(input: ClassNotificationInfoInput) {
  const location = requiredText(input.location, "培训地点");
  const contactName = requiredText(input.contactName, "联系人");
  const contactPhone = requiredText(input.contactPhone, "联系电话");

  return {
    plannedStartTime: parseChinaDateTimeInput(input.startTime, "开班时间"),
    checkinTime: parseChinaDateTimeInput(input.checkinTime, "报到时间"),
    location,
    contactName,
    contactPhone,
    checkinNotice: input.note.trim(),
  };
}

function requiredText(value: string, label: string) {
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${label}不能为空`);
  return trimmed;
}
