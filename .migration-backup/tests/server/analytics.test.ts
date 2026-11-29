import { PrismaClient } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { trackVisitEvent } from "@/server/analytics";
import { resetTestDb } from "../helpers/test-db";

let prisma: PrismaClient;

beforeEach(async () => {
  prisma = await resetTestDb();
});

afterEach(async () => {
  await prisma.$disconnect();
});

describe("trackVisitEvent", () => {
  it("creates a visit event with source, device type, class id, and hashed IP", async () => {
    const event = await trackVisitEvent(prisma, {
      path: "/classes/class-1/register",
      classId: "class-1",
      source: "poster",
      headers: new Headers({
        "user-agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)",
        "x-forwarded-for": "203.0.113.10, 10.0.0.1",
      }),
    });

    expect(event).toMatchObject({
      path: "/classes/class-1/register",
      classId: "class-1",
      source: "poster",
      deviceType: "mobile",
    });
    expect(event.ipHash).toBeTruthy();
    expect(event.ipHash).not.toBe("203.0.113.10");

    const stored = await prisma.visitEvent.findMany();
    expect(stored).toHaveLength(1);
    expect(stored[0].ipHash).toBe(event.ipHash);
  });

  it("defaults missing source to direct and stores a safe placeholder without an IP", async () => {
    const event = await trackVisitEvent(prisma, {
      path: "/",
      headers: new Headers({
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      }),
    });

    expect(event.source).toBe("direct");
    expect(event.deviceType).toBe("desktop");
    expect(event.ipHash).toBe("unknown");
  });
});
