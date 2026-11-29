export type SmsResult =
  | { ok: true; channel: string }
  | { ok: false; channel: string; failReason: string };

export async function sendSms(input: {
  mobile: string;
  content: string;
}): Promise<SmsResult> {
  void input;
  const provider = process.env.SMS_PROVIDER ?? "simulated";
  if (provider === "simulated") {
    return { ok: true, channel: "SIMULATED_SMS" };
  }

  const hasCredentials =
    process.env.SMS_ACCESS_KEY &&
    process.env.SMS_ACCESS_SECRET &&
    process.env.SMS_SIGN_NAME &&
    process.env.SMS_TEMPLATE_ID;

  if (!hasCredentials) {
    return {
      ok: false,
      channel: provider,
      failReason: "真实短信供应商尚未配置完整凭证",
    };
  }

  return {
    ok: false,
    channel: provider,
    failReason: "真实短信供应商适配器尚未启用",
  };
}
