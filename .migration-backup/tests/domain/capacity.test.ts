import { describe, expect, it } from "vitest";
import { allocateEnrollmentStatus, nextClassStatus } from "@/domain/capacity";

describe("capacity rules", () => {
  it("assigns formal status while formal capacity remains", () => {
    expect(
      allocateEnrollmentStatus({
        formalCount: 39,
        maxFormalCount: 40,
        waitlistEnabled: true,
      }),
    ).toBe("FORMAL");
  });

  it("assigns waitlist status after formal capacity is full", () => {
    expect(
      allocateEnrollmentStatus({
        formalCount: 40,
        maxFormalCount: 40,
        waitlistEnabled: true,
      }),
    ).toBe("WAITLIST");
  });

  it("blocks registration after full capacity when waitlist is disabled", () => {
    expect(
      allocateEnrollmentStatus({
        formalCount: 40,
        maxFormalCount: 40,
        waitlistEnabled: false,
      }),
    ).toBe("FULL");
  });

  it("moves a published class to ready to open at 40 formal enrollments", () => {
    expect(
      nextClassStatus({
        currentStatus: "PUBLISHED",
        formalCount: 40,
        minOpenCount: 40,
      }),
    ).toBe("READY_TO_OPEN");
  });

  it("does not downgrade a notified class", () => {
    expect(
      nextClassStatus({
        currentStatus: "NOTIFIED",
        formalCount: 40,
        minOpenCount: 40,
      }),
    ).toBe("NOTIFIED");
  });
});
