import { createHmac } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { normalizeSource } from "@/domain/source";
import { getEnv } from "@/lib/env";
import { getDeviceType } from "@/lib/request";

type DbClient = PrismaClient | Prisma.TransactionClient;
type HeaderReader = Pick<Headers, "get">;

type TrackVisitInput = {
  path: string;
  classId?: string;
  source?: string | null;
  headers: HeaderReader;
};

function firstHeaderValue(value: string | null) {
  return value?.split(",")[0]?.trim() || null;
}

function getIpFromHeaders(headers: HeaderReader) {
  const forwarded = firstHeaderValue(headers.get("x-forwarded-for"));
  if (forwarded) return forwarded;
  return firstHeaderValue(headers.get("x-real-ip"));
}

function hashIp(ip: string | null) {
  if (!ip) return "unknown";
  return createHmac("sha256", getEnv().sessionSecret).update(ip).digest("hex");
}

export async function trackVisitEvent(prisma: DbClient, input: TrackVisitInput) {
  const ip = getIpFromHeaders(input.headers);

  return prisma.visitEvent.create({
    data: {
      path: input.path,
      classId: input.classId,
      source: normalizeSource(input.source),
      deviceType: getDeviceType(input.headers.get("user-agent")),
      ipHash: hashIp(ip),
    },
  });
}
