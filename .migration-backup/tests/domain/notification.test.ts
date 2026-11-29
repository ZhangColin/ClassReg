import { describe, expect, it } from "vitest";
import {
  buildNotificationContent,
  selectNotificationRecipients,
} from "@/domain/notification";

const enrollments = [
  { id: "e1", status: "FORMAL", mobile: "13800138000" },
  { id: "e2", status: "WAITLIST", mobile: "13800138001" },
  { id: "e3", status: "CANCELED", mobile: "13800138002" },
] as const;

describe("notification rules", () => {
  it("renders the PRD SMS content", () => {
    const content = buildNotificationContent({
      className: "文旅融合高质量发展专题培训班",
      startTime: "2026-07-01 09:00",
      checkinTime: "2026-06-30 14:00",
      location: "北京",
      detailUrl: "https://example.test/notice/token",
      contactName: "招生办公室",
      contactPhone: "010-00000000",
    });

    expect(content).toContain("【文干院】");
    expect(content).toContain("文旅融合高质量发展专题培训班");
    expect(content).toContain("详情：https://example.test/notice/token");
  });

  it("selects formal recipients by default and excludes waitlist", () => {
    const selected = selectNotificationRecipients(enrollments, {
      includeWaitlist: false,
    });
    expect(selected.map((item) => item.id)).toEqual(["e1"]);
  });

  it("includes waitlist recipients only when requested", () => {
    const selected = selectNotificationRecipients(enrollments, {
      includeWaitlist: true,
    });
    expect(selected.map((item) => item.id)).toEqual(["e1", "e2"]);
  });
});
