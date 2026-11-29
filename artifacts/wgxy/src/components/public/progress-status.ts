import { CLASS_STATUS_LABEL } from "@/domain/constants";

export function statusLabel(status: string) {
  return CLASS_STATUS_LABEL[status as keyof typeof CLASS_STATUS_LABEL] ?? status;
}

export function canRegister(status: string) {
  return status === "PUBLISHED" || status === "READY_TO_OPEN";
}

export function statusTone(status: string) {
  if (status === "PUBLISHED" || status === "READY_TO_OPEN") return "open";
  if (status === "CLOSED" || status === "ENDED") return "closed";
  return "neutral";
}
