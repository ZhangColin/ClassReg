const chinaTimeZone = "Asia/Shanghai";
const chinaDateTimePattern =
  /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/;

export function formatChinaDateTimeInput(date?: Date | null) {
  if (!date) return "";

  const parts = new Intl.DateTimeFormat("zh-CN", {
    timeZone: chinaTimeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    hourCycle: "h23",
  }).formatToParts(date);

  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${value("year")}-${value("month")}-${value("day")} ${value("hour")}:${value("minute")}`;
}

export function parseChinaDateTimeInput(value: string, label: string) {
  const trimmed = value.trim();
  const match = chinaDateTimePattern.exec(trimmed);
  if (!match) throw invalidDateError(label);

  const [, year, month, day, hour, minute] = match;
  const date = new Date(`${year}-${month}-${day}T${hour}:${minute}:00+08:00`);
  if (
    Number.isNaN(date.getTime()) ||
    formatChinaDateTimeInput(date) !== trimmed
  ) {
    throw invalidDateError(label);
  }

  return date;
}

function invalidDateError(label: string) {
  return new Error(`${label}格式应为 YYYY-MM-DD HH:mm`);
}
