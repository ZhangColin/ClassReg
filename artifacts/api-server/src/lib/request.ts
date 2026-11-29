import type { Request } from "express";

export function getClientIp(req: Request) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0]?.trim() ?? "127.0.0.1";
  }
  return req.ip ?? "127.0.0.1";
}

export function getDeviceType(userAgent: string | null | undefined) {
  const value = userAgent ?? "";
  if (/Mobile|Android|iPhone|iPad/i.test(value)) return "mobile";
  return "desktop";
}

// Adapter so analytics.trackVisitEvent (which expects a Headers-like reader) keeps working.
export function headerReaderFromRequest(req: Request) {
  return {
    get(name: string): string | null {
      const value = req.headers[name.toLowerCase()];
      if (Array.isArray(value)) return value[0] ?? null;
      return (value as string | undefined) ?? null;
    },
  };
}
