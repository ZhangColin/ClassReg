export const CLASS_CATEGORIES = [
  "思想教育",
  "专题培训",
  "岗位培训",
  "业务培训",
  "综合培训",
] as const;

export const GENDERS = ["男", "女"] as const;

export const COMMON_ETHNICITIES = [
  "汉族",
  "蒙古族",
  "回族",
  "藏族",
  "维吾尔族",
] as const;

export const CLASS_STATUS = {
  DRAFT: "DRAFT",
  PUBLISHED: "PUBLISHED",
  READY_TO_OPEN: "READY_TO_OPEN",
  NOTIFIED: "NOTIFIED",
  CLOSED: "CLOSED",
  ENDED: "ENDED",
} as const;

export const ENROLLMENT_STATUS = {
  FORMAL: "FORMAL",
  WAITLIST: "WAITLIST",
  CANCELED: "CANCELED",
} as const;

export const NOTIFICATION_STATUS = {
  UNSENT: "UNSENT",
  SENT: "SENT",
  FAILED: "FAILED",
} as const;

export type ClassStatus = keyof typeof CLASS_STATUS;
export type EnrollmentStatus = keyof typeof ENROLLMENT_STATUS;
export type NotificationStatus = keyof typeof NOTIFICATION_STATUS;

export const CLASS_STATUS_LABEL: Record<ClassStatus, string> = {
  DRAFT: "未发布",
  PUBLISHED: "招生中",
  READY_TO_OPEN: "已达成班人数",
  NOTIFIED: "已通知开班",
  CLOSED: "报名截止",
  ENDED: "已结束",
};

export const ENROLLMENT_STATUS_LABEL: Record<EnrollmentStatus, string> = {
  FORMAL: "正式报名",
  WAITLIST: "候补",
  CANCELED: "已取消",
};

export const NOTIFICATION_STATUS_LABEL: Record<NotificationStatus, string> = {
  UNSENT: "未通知",
  SENT: "已通知",
  FAILED: "发送失败",
};
