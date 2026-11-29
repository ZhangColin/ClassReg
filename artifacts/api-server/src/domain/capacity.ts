import { CLASS_STATUS, type ClassStatus, type EnrollmentStatus } from "./constants";

export type AllocationStatus = EnrollmentStatus | "FULL";

export function allocateEnrollmentStatus(input: {
  formalCount: number;
  maxFormalCount: number;
  waitlistEnabled: boolean;
}): AllocationStatus {
  if (input.formalCount < input.maxFormalCount) return "FORMAL";
  return input.waitlistEnabled ? "WAITLIST" : "FULL";
}

export function nextClassStatus(input: {
  currentStatus: ClassStatus;
  formalCount: number;
  minOpenCount: number;
}): ClassStatus {
  if (input.currentStatus !== CLASS_STATUS.PUBLISHED) return input.currentStatus;
  if (input.formalCount >= input.minOpenCount) return "READY_TO_OPEN";
  return input.currentStatus;
}
