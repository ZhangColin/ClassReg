type NotificationFields = {
  className: string;
  startTime: string;
  checkinTime: string;
  location: string;
  detailUrl: string;
  contactName: string;
  contactPhone: string;
  note?: string;
};

type Recipient = {
  id: string;
  status: string;
  mobile: string;
};

export function buildNotificationContent(fields: NotificationFields) {
  const note = fields.note ? `备注：${fields.note}。` : "";
  return `【文干院】您报名的《${fields.className}》已达到开班人数，拟于${fields.startTime}开班。请于${fields.checkinTime}到${fields.location}报到。${note}详情：${fields.detailUrl}。联系人：${fields.contactName} ${fields.contactPhone}`;
}

export function selectNotificationRecipients<T extends Recipient>(
  enrollments: readonly T[],
  options: { includeWaitlist: boolean; selectedIds?: string[] },
) {
  const allowedStatuses = new Set(
    options.includeWaitlist ? ["FORMAL", "WAITLIST"] : ["FORMAL"],
  );
  const selectedIds = options.selectedIds ? new Set(options.selectedIds) : null;

  return enrollments.filter((enrollment) => {
    if (!allowedStatuses.has(enrollment.status)) return false;
    if (selectedIds && !selectedIds.has(enrollment.id)) return false;
    return true;
  });
}
