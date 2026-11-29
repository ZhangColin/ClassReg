import { describe, expect, it } from "vitest";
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
  source: "homepage",
  deviceType: "mobile",
};

describe("parseRegistrationInput", () => {
  it("accepts a complete mainland China mobile registration", () => {
    const result = parseRegistrationInput(validInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.mobile).toBe("13800138000");
      expect(result.data.name).toBe("张三");
    }
  });

  it("rejects missing required fields with reader-facing messages", () => {
    const result = parseRegistrationInput({
      ...validInput,
      name: "",
      privacyAccepted: false,
    });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.name).toBe("请输入2至20个字符的姓名");
      expect(result.errors.privacyAccepted).toBe("请先阅读并同意个人信息收集说明");
    }
  });

  it("rejects invalid mobile numbers", () => {
    const result = parseRegistrationInput({ ...validInput, mobile: "12345" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.mobile).toBe("请输入有效的中国大陆手机号");
    }
  });
});
