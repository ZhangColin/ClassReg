import { describe, expect, it } from "vitest";
import { normalizeSource } from "@/domain/source";
import { parseRegistrationInput } from "@/domain/validation";

const validInput = {
  classId: "class-1",
  name: "张三",
  gender: "男",
  organization: "北京市文化和旅游局",
  position: "科员",
  ethnicity: "汉族",
  mobile: "13800138000",
  privacyAccepted: true,
  source: " QR Campaign 2026 !!! ",
  deviceType: "mobile",
};

describe("normalizeSource", () => {
  it("normalizes sources consistently for analytics and registration", () => {
    expect(normalizeSource(" QR Campaign 2026 !!! ")).toBe("qrcampaign2026");

    const result = parseRegistrationInput(validInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.source).toBe("qrcampaign2026");
    }
  });

  it("defaults empty or unsafe sources to direct", () => {
    expect(normalizeSource(" !!! ")).toBe("direct");
  });
});
