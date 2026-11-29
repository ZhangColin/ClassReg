import { useState } from "react";
import { useLocation } from "wouter";
import { Info, SendHorizontal } from "lucide-react";
import { PublicPageShell } from "@/components/public/page-shell";
import { apiPost, ApiError } from "@/lib/api";

type Errors = Record<string, string>;

const MOBILE_RE = /^1[3-9]\d{9}$/;

function validateMobile(val: string) {
  if (!val) return "请输入联系手机号";
  if (!/^\d+$/.test(val)) return "手机号只能包含数字";
  if (val.length !== 11) return "手机号应为11位";
  if (!MOBILE_RE.test(val)) return "请输入有效的中国大陆手机号";
  return "";
}

export default function ApplyPage() {
  const [, setLocation] = useLocation();
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [contactMobile, setContactMobile] = useState("");
  const [mobileError, setMobileError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const mErr = validateMobile(contactMobile);
    if (mErr) { setMobileError(mErr); return; }
    const fd = new FormData(e.currentTarget);
    const expectedDaysRaw = fd.get("expectedDays");
    const headCountRaw = fd.get("headCount");
    const payload = {
      topic: String(fd.get("topic") ?? ""),
      description: String(fd.get("description") ?? ""),
      expectedStartDate: String(fd.get("expectedStartDate") ?? ""),
      expectedDays: expectedDaysRaw ? Number(expectedDaysRaw) : undefined,
      headCount: headCountRaw ? Number(headCountRaw) : 1,
      contactName: String(fd.get("contactName") ?? ""),
      contactOrganization: String(fd.get("contactOrganization") ?? ""),
      contactPosition: String(fd.get("contactPosition") ?? ""),
      contactMobile,
      contactEmail: String(fd.get("contactEmail") ?? ""),
    };

    setPending(true);
    setErrors({});
    try {
      const result = await apiPost<{ id: string }>("/training-requests", payload);
      setPending(false);
      setLocation(`/apply/success?id=${result.id}`);
    } catch (err) {
      setPending(false);
      const apiErr = err instanceof ApiError ? err : null;
      const fieldErrors =
        apiErr?.data &&
        typeof apiErr.data === "object" &&
        "errors" in apiErr.data
          ? (apiErr.data as { errors: Errors }).errors
          : undefined;
      setErrors(fieldErrors ?? { form: apiErr?.message ?? "提交失败，请稍后重试" });
    }
  }

  return (
    <PublicPageShell>
      <div className="mx-auto max-w-[720px] px-4 py-10 md:py-14">
        <div className="mb-8">
          <h1 className="font-serif text-2xl font-bold text-ink md:text-3xl">申请定制培训班</h1>
          <p className="mt-2 text-sm leading-7 text-muted">
            请填写以下信息，提交后教务人员将尽快与您联系，协商培训安排。
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-8">
          {errors.form ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-vermilion">
              {errors.form}
            </div>
          ) : null}

          {/* 培训需求 */}
          <Section title="培训需求">
            <TextareaField
              label="培训主题"
              name="topic"
              rows={2}
              placeholder="请简明描述您希望开展的培训主题，例如：文旅融合政策解读与实践"
              error={errors.topic}
              required
            />
            <TextareaField
              label="需求说明"
              name="description"
              rows={5}
              placeholder="请详细说明培训背景、学习目标、课程方向、特殊要求等"
              error={errors.description}
              required
            />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Field
                label="期望培训时间"
                name="expectedStartDate"
                placeholder="例如：2026年9月（可填大致时段）"
                error={errors.expectedStartDate}
              />
              <NumberField
                label="期望培训天数"
                name="expectedDays"
                placeholder="例如：5"
                min={1}
                max={365}
                error={errors.expectedDays}
                hint="可不填"
              />
            </div>
            <NumberField
              label="预计参训人数"
              name="headCount"
              placeholder="请输入预计人数"
              min={1}
              max={9999}
              defaultValue={1}
              error={errors.headCount}
              required
            />
          </Section>

          {/* 联系人信息 */}
          <Section title="联系人信息">
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Field
                label="联系人姓名"
                name="contactName"
                placeholder="请输入联系人真实姓名"
                error={errors.contactName}
                required
              />
              <Field
                label="联系人职务"
                name="contactPosition"
                placeholder="请输入联系人职务（选填）"
                error={errors.contactPosition}
              />
            </div>
            <Field
              label="联系人单位"
              name="contactOrganization"
              placeholder="请输入单位全称"
              error={errors.contactOrganization}
              required
            />
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <label className="block">
                <span className="text-sm font-medium text-ink">
                  联系手机 <span className="text-red-700">*</span>
                </span>
                <input
                  name="contactMobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel"
                  maxLength={11}
                  placeholder="请输入11位手机号"
                  value={contactMobile}
                  onChange={(e) => {
                    const v = e.target.value.replace(/\D/g, "").slice(0, 11);
                    setContactMobile(v);
                    setMobileError("");
                    if (errors.contactMobile) setErrors((p) => ({ ...p, contactMobile: "" }));
                  }}
                  onBlur={() => setMobileError(validateMobile(contactMobile))}
                  className={`mt-2 w-full rounded-lg border px-4 py-3 text-base text-ink placeholder:text-muted/60 focus:outline-none ${
                    mobileError || errors.contactMobile
                      ? "border-red-400 bg-red-50"
                      : "border-slate-200 bg-surface-low focus:border-vermilion focus:bg-surface"
                  }`}
                />
                {(mobileError || errors.contactMobile) ? (
                  <p className="mt-1.5 text-sm text-vermilion">{mobileError || errors.contactMobile}</p>
                ) : null}
              </label>
              <Field
                label="联系邮箱"
                name="contactEmail"
                type="email"
                placeholder="联系邮箱（选填）"
                inputMode="email"
                autoComplete="email"
                error={errors.contactEmail}
              />
            </div>
          </Section>

          <button
            type="submit"
            disabled={pending}
            aria-busy={pending}
            className="flex w-full items-center justify-center gap-3 rounded-lg bg-vermilion px-5 py-4 text-base font-bold text-white shadow-card hover:bg-vermilion-dark disabled:opacity-60"
          >
            {pending ? "提交中…" : "提交申请"}
            <SendHorizontal className="h-5 w-5" aria-hidden />
          </button>
        </form>
      </div>
    </PublicPageShell>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-surface p-6 shadow-card md:p-8">
      <h2 className="mb-6 text-base font-semibold text-ink">{title}</h2>
      <div className="grid gap-6">{children}</div>
    </div>
  );
}

function Field({
  label,
  name,
  placeholder,
  error,
  type = "text",
  inputMode,
  autoComplete,
  required,
}: {
  label: string;
  name: string;
  placeholder: string;
  error?: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">
        {label}
        {required ? <span className="ml-1 text-red-700">*</span> : null}
      </span>
      <input
        name={name}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="mt-2 w-full rounded-lg border border-slate-200 bg-surface-low px-4 py-3 text-base text-ink placeholder:text-muted/60 focus:border-vermilion focus:bg-surface focus:outline-none"
      />
      <ErrorText message={error} />
    </label>
  );
}

function TextareaField({
  label,
  name,
  placeholder,
  rows,
  error,
  required,
}: {
  label: string;
  name: string;
  placeholder: string;
  rows?: number;
  error?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">
        {label}
        {required ? <span className="ml-1 text-red-700">*</span> : null}
      </span>
      <textarea
        name={name}
        rows={rows ?? 3}
        placeholder={placeholder}
        className="mt-2 w-full rounded-lg border border-slate-200 bg-surface-low px-4 py-3 text-base text-ink placeholder:text-muted/60 focus:border-vermilion focus:bg-surface focus:outline-none"
      />
      <ErrorText message={error} />
    </label>
  );
}

function NumberField({
  label,
  name,
  placeholder,
  min,
  max,
  defaultValue,
  error,
  hint,
  required,
}: {
  label: string;
  name: string;
  placeholder: string;
  min?: number;
  max?: number;
  defaultValue?: number;
  error?: string;
  hint?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">
        {label}
        {required ? <span className="ml-1 text-red-700">*</span> : null}
      </span>
      <input
        name={name}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="mt-2 w-full rounded-lg border border-slate-200 bg-surface-low px-4 py-3 text-base text-ink placeholder:text-muted/60 focus:border-vermilion focus:bg-surface focus:outline-none"
      />
      {hint ? (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-muted">
          <Info className="h-3.5 w-3.5" aria-hidden />
          {hint}
        </p>
      ) : null}
      <ErrorText message={error} />
    </label>
  );
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-sm text-vermilion">{message}</p>;
}
