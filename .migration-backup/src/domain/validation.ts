import { z } from "zod";
import { GENDERS } from "./constants";
import { normalizeSource } from "./source";

const mobilePattern = /^1[3-9]\d{9}$/;

const registrationSchema = z.object({
  classId: z.string().trim().min(1),
  name: z.string().trim().min(2).max(20),
  gender: z.enum(GENDERS),
  organization: z.string().trim().min(2).max(100),
  position: z.string().trim().min(2).max(50),
  ethnicity: z.string().trim().min(1).max(20),
  mobile: z.string().trim().regex(mobilePattern),
  privacyAccepted: z.literal(true),
  source: z
    .preprocess((value) => normalizeSource(typeof value === "string" ? value : null), z.string())
    .default("direct"),
  deviceType: z.string().trim().min(1).default("unknown"),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;

type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; errors: Record<string, string> };

const registrationMessages: Record<string, string> = {
  classId: "缺少报名班次",
  name: "请输入2至20个字符的姓名",
  gender: "请选择性别",
  organization: "请输入2至100个字符的单位名称",
  position: "请输入2至50个字符的职务",
  ethnicity: "请输入民族",
  mobile: "请输入有效的中国大陆手机号",
  privacyAccepted: "请先阅读并同意个人信息收集说明",
};

export function parseRegistrationInput(input: unknown): ParseResult<RegistrationInput> {
  const parsed = registrationSchema.safeParse(input);
  if (parsed.success) return { success: true, data: parsed.data };

  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0]);
    errors[key] = registrationMessages[key] ?? issue.message;
  }

  return { success: false, errors };
}
