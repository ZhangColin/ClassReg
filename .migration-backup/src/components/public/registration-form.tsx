"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Info, SendHorizontal } from "lucide-react";
import { COMMON_ETHNICITIES } from "@/domain/constants";
import { parseRegistrationInput } from "@/domain/validation";

type RegistrationFormProps = {
  classId: string;
  className: string;
  source?: string;
};

type Errors = Record<string, string>;

export function RegistrationForm({
  classId,
  className,
  source,
}: RegistrationFormProps) {
  const router = useRouter();
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const payload = {
      classId,
      name: String(formData.get("name") ?? ""),
      gender: String(formData.get("gender") ?? ""),
      organization: String(formData.get("organization") ?? ""),
      position: String(formData.get("position") ?? ""),
      ethnicity: String(formData.get("ethnicity") ?? ""),
      mobile: String(formData.get("mobile") ?? ""),
      privacyAccepted: formData.get("privacyAccepted") === "on",
      source: source ?? "web",
      deviceType: /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent)
        ? "mobile"
        : "desktop",
    };

    const parsed = parseRegistrationInput(payload);
    if (!parsed.success) {
      setErrors(parsed.errors);
      return;
    }

    setPending(true);
    setErrors({});

    const response = await fetch("/api/enrollments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(parsed.data),
    });
    const result = (await response.json()) as {
      id?: string;
      status?: string;
      message?: string;
      errors?: Errors;
    };

    setPending(false);

    if (!response.ok || !result.id) {
      setErrors(result.errors ?? { form: result.message ?? "报名提交失败" });
      return;
    }

    router.push(
      `/enrollments/${result.id}/${result.status === "WAITLIST" ? "waitlist" : "success"}`,
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-surface p-6 shadow-card md:p-8">
        <p className="text-sm text-muted">报名班次</p>
        <h2 className="mt-1 font-serif text-xl font-semibold text-ink">{className}</h2>
      </div>

      {errors.form ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-vermilion">
          {errors.form}
        </div>
      ) : null}

      <div className="rounded-xl border border-slate-200 bg-surface p-6 shadow-card md:p-8">
        <div className="grid gap-7">
          <Field label="姓名" name="name" placeholder="请输入您的真实姓名" error={errors.name} />
          <GenderField error={errors.gender} />
          <Field label="单位" name="organization" placeholder="请输入所在单位全称" error={errors.organization} />
          <Field label="职务" name="position" placeholder="请输入当前职务" error={errors.position} />
          <EthnicityField error={errors.ethnicity} />
          <Field
            label="手机"
            displayLabel="手机号码"
            name="mobile"
            placeholder="请输入11位有效手机号"
            error={errors.mobile}
            inputMode="numeric"
            autoComplete="tel"
            hint="请输入11位有效手机号"
          />
        </div>
      </div>

      <label className="flex items-start gap-3 rounded-lg border border-outline-variant bg-[#fdfcf8] p-4 text-sm leading-6 text-muted">
        <input name="privacyAccepted" type="checkbox" className="mt-1 h-4 w-4 rounded border-outline" />
        <span>我已阅读并同意学院为培训报名、开班通知、教务管理等目的收集和使用上述信息。</span>
      </label>
      <ErrorText message={errors.privacyAccepted} />

      <button
        type="submit"
        disabled={pending || !isHydrated}
        aria-busy={pending || !isHydrated}
        className="flex w-full items-center justify-center gap-3 rounded-lg bg-vermilion px-5 py-4 text-base font-bold text-white shadow-card hover:bg-vermilion-dark disabled:opacity-60"
      >
        {pending ? "提交中" : "提交报名"}
        <SendHorizontal className="h-5 w-5" aria-hidden="true" />
      </button>
    </form>
  );
}

function Field({
  label,
  displayLabel,
  name,
  placeholder,
  error,
  inputMode,
  autoComplete,
  type = "text",
  hint,
}: {
  label: string;
  displayLabel?: string;
  name: string;
  placeholder: string;
  error?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  type?: string;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">
        {displayLabel ?? label}
        {name !== "email" ? <span className="ml-1 text-red-700">*</span> : null}
      </span>
      <input
        id={name}
        name={name}
        aria-label={label}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="mt-3 w-full rounded-lg border border-slate-200 bg-surface-low px-4 py-4 text-base text-ink placeholder:text-muted/65 focus:border-vermilion focus:bg-surface"
      />
      {hint ? (
        <p className="mt-2 flex items-center gap-1 text-sm text-muted">
          <Info className="h-4 w-4" aria-hidden="true" />
          {hint}
        </p>
      ) : null}
      <ErrorText message={error} />
    </label>
  );
}

function GenderField({ error }: { error?: string }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink">
        性别 <span className="ml-1 text-red-700">*</span>
      </legend>
      <div className="mt-3 flex gap-8">
        {["男", "女"].map((gender) => (
          <label key={gender} className="flex cursor-pointer items-center gap-3 text-base text-ink">
            <input
              type="radio"
              name="gender"
              value={gender}
              className="h-6 w-6 border-outline text-vermilion focus:ring-vermilion"
            />
            {gender}
          </label>
        ))}
      </div>
      <ErrorText message={error} />
    </fieldset>
  );
}

function EthnicityField({ error }: { error?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">
        民族 <span className="ml-1 text-red-700">*</span>
      </span>
      <select
        id="ethnicity"
        name="ethnicity"
        aria-label="民族"
        defaultValue=""
        className="mt-3 w-full rounded-lg border border-slate-200 bg-surface-low px-4 py-4 text-base text-ink focus:border-vermilion focus:bg-surface"
      >
        <option value="">请选择民族</option>
        {COMMON_ETHNICITIES.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
      <ErrorText message={error} />
    </label>
  );
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-2 text-sm text-vermilion">{message}</p>;
}
