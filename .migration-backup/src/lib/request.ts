import type { NextRequest } from "next/server";

export function getClientIp(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1";
}

export function getDeviceType(userAgent: string | null) {
  const value = userAgent ?? "";
  if (/Mobile|Android|iPhone|iPad/i.test(value)) return "mobile";
  return "desktop";
}
