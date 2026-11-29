import { describe, expect, it } from "vitest";
import {
  formatChinaDateTimeInput,
  parseChinaDateTimeInput,
} from "@/lib/china-time";

describe("China date-time helpers", () => {
  it("formats persisted UTC instants as Asia/Shanghai form values", () => {
    expect(formatChinaDateTimeInput(new Date("2026-08-01T01:30:00.000Z"))).toBe(
      "2026-08-01 09:30",
    );
  });

  it("parses strict Asia/Shanghai form values", () => {
    expect(parseChinaDateTimeInput("2026-08-01 09:30", "开班时间").toISOString()).toBe(
      "2026-08-01T01:30:00.000Z",
    );
  });

  it("rejects invalid calendar values", () => {
    expect(() => parseChinaDateTimeInput("2026-02-31 09:30", "开班时间")).toThrow(
      "开班时间格式应为 YYYY-MM-DD HH:mm",
    );
  });
});
