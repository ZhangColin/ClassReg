import {
  ENROLLMENT_STATUS_LABEL,
  NOTIFICATION_STATUS_LABEL,
  type EnrollmentStatus,
  type NotificationStatus,
} from "./constants";

export const ENROLLMENT_EXPORT_HEADERS = [
  "班次名称",
  "姓名",
  "性别",
  "单位",
  "职务",
  "民族",
  "手机",
  "报名时间",
  "报名状态",
  "通知状态",
] as const;

export type EnrollmentExportSource = {
  className: string;
  name: string;
  gender: string;
  organization: string;
  position: string;
  ethnicity: string;
  mobile: string;
  createdAt: Date;
  status: string;
  notificationStatus: string;
};

export function toEnrollmentExportRows(enrollments: EnrollmentExportSource[]) {
  return enrollments.map((enrollment) => ({
    班次名称: enrollment.className,
    姓名: enrollment.name,
    性别: enrollment.gender,
    单位: enrollment.organization,
    职务: enrollment.position,
    民族: enrollment.ethnicity,
    手机: enrollment.mobile,
    报名时间: formatDateTime(enrollment.createdAt),
    报名状态:
      ENROLLMENT_STATUS_LABEL[enrollment.status as EnrollmentStatus] ??
      enrollment.status,
    通知状态:
      NOTIFICATION_STATUS_LABEL[
        enrollment.notificationStatus as NotificationStatus
      ] ?? enrollment.notificationStatus,
  }));
}

function formatDateTime(date: Date) {
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });

  return formatter.format(date).replace(/\//g, "-");
}
