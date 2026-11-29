import { useLocation } from "wouter";
import { useEffect, useRef, useState } from "react";
import { CheckCircle, Info, SendHorizontal } from "lucide-react";
import { parseRegistrationInput } from "@/domain/validation";
import { apiPost, apiGet, ApiError } from "@/lib/api";

type RegistrationFormProps = {
  classId: string;
  className: string;
  source?: string;
};

type Errors = Record<string, string>;

type Profile = {
  name: string;
  gender: string;
  organization: string;
  position: string;
  ethnicity: string;
  email: string;
};

const MOBILE_RE = /^1[3-9]\d{9}$/;

export function RegistrationForm({
  classId,
  className,
  source,
}: RegistrationFormProps) {
  const [, setLocation] = useLocation();
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Controlled prefillable fields
  const [name, setName] = useState("");
  const [gender, setGender] = useState("");
  const [organization, setOrganization] = useState("");
  const [position, setPosition] = useState("");
  const [ethnicity, setEthnicity] = useState("");
  const [email, setEmail] = useState("");
  const [prefilled, setPrefilled] = useState(false);

  // Mobile inline validation
  const [mobile, setMobile] = useState("");
  const [mobileError, setMobileError] = useState("");
  const prefillRef = useRef(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  function validateMobile(val: string) {
    if (!val) return "";
    if (!/^\d+$/.test(val)) return "手机号只能包含数字";
    if (val.length !== 11) return "手机号应为11位";
    if (!MOBILE_RE.test(val)) return "请输入有效的中国大陆手机号";
    return "";
  }

  async function onMobileBlur() {
    const val = mobile.trim();
    const err = validateMobile(val);
    setMobileError(err);
    if (err || prefillRef.current) return;
    try {
      const data = await apiGet<{ profile: Profile | null }>(
        `/public/students/prefill?mobile=${encodeURIComponent(val)}`,
      );
      if (data.profile) {
        const p = data.profile;
        if (p.name) setName(p.name);
        if (p.gender) setGender(p.gender);
        if (p.organization) setOrganization(p.organization);
        if (p.position) setPosition(p.position);
        if (p.ethnicity) setEthnicity(p.ethnicity);
        if (p.email) setEmail(p.email);
        setPrefilled(true);
        prefillRef.current = true;
      }
    } catch {
      // silently ignore prefill errors
    }
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    const mErr = validateMobile(mobile.trim());
    if (mErr) {
      setMobileError(mErr);
      setErrors((prev) => ({ ...prev, mobile: mErr }));
      return;
    }

    const payload = {
      classId,
      registrationType: "individual",
      headCount: 1,
      name,
      gender,
      organization,
      position,
      ethnicity,
      mobile: mobile.trim(),
      email,
      password: String(formData.get("password") ?? ""),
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

    try {
      const result = await apiPost<{ id?: string; status?: string }>(
        "/enrollments",
        parsed.data,
      );
      setPending(false);
      if (!result.id) {
        setErrors({ form: "报名提交失败" });
        return;
      }
      setLocation(
        `/enrollments/${result.id}/${result.status === "WAITLIST" ? "waitlist" : "success"}`,
      );
    } catch (error) {
      setPending(false);
      const apiErr = error instanceof ApiError ? error : null;
      const fieldErrors =
        apiErr?.data &&
        typeof apiErr.data === "object" &&
        "errors" in apiErr.data
          ? ((apiErr.data as { errors: Errors }).errors as Errors)
          : undefined;
      setErrors(fieldErrors ?? { form: apiErr?.message ?? "报名提交失败" });
    }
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
          {/* Mobile field — top of personal info so prefill happens first */}
          <div className="space-y-1">
            <label htmlFor="mobile" className="text-sm font-medium text-ink">
              手机号码 <span className="text-red-700">*</span>
            </label>
            <input
              id="mobile"
              name="mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={11}
              placeholder="请输入11位手机号，填写后自动识别历史信息"
              value={mobile}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 11);
                setMobile(v);
                setMobileError("");
                if (errors.mobile) setErrors((prev) => ({ ...prev, mobile: "" }));
              }}
              onBlur={onMobileBlur}
              className={`mt-1 w-full rounded-lg border px-4 py-4 text-base text-ink placeholder:text-muted/60 focus:outline-none ${
                mobileError
                  ? "border-red-400 bg-red-50 focus:border-red-400"
                  : "border-slate-200 bg-surface-low focus:border-vermilion focus:bg-surface"
              }`}
            />
            {mobileError || errors.mobile ? (
              <p className="text-sm text-vermilion">{mobileError || errors.mobile}</p>
            ) : (
              <p className="flex items-center gap-1 text-sm text-muted">
                <Info className="h-4 w-4" aria-hidden />
                填写后将自动识别您的历史报名信息
              </p>
            )}
          </div>

          {/* Prefill banner */}
          {prefilled ? (
            <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              已自动填入您的历史报名信息，请核对后提交。密码需重新输入。
            </div>
          ) : null}

          <div>
            <div className="grid gap-7">
              <ControlledField
                label="姓名"
                name="name"
                placeholder="请输入您的真实姓名"
                value={name}
                onChange={setName}
                error={errors.name}
              />
              <GenderField
                value={gender}
                onChange={setGender}
                error={errors.gender}
              />
              <ControlledField
                label="单位"
                name="organization"
                placeholder="请输入所在单位全称"
                value={organization}
                onChange={setOrganization}
                error={errors.organization}
              />
              <ControlledField
                label="职务"
                name="position"
                placeholder="请输入当前职务"
                value={position}
                onChange={setPosition}
                error={errors.position}
              />
              <ControlledField
                label="民族"
                name="ethnicity"
                placeholder="请输入民族（如：汉族）"
                value={ethnicity}
                onChange={setEthnicity}
                error={errors.ethnicity}
                maxLength={20}
              />
              <ControlledField
                label="电子邮箱"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="请输入电子邮箱"
                value={email}
                onChange={setEmail}
                error={errors.email}
                hint="用于接收报名及相关回复信息"
              />
              <div className="space-y-1">
                <label htmlFor="password" className="text-sm font-medium text-ink">
                  登录密码 <span className="text-red-700">*</span>
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="请设置6至50位登录密码"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-surface-low px-4 py-4 text-base text-ink placeholder:text-muted/60 focus:border-vermilion focus:bg-surface focus:outline-none"
                />
                <p className="flex items-center gap-1 text-sm text-muted">
                  <Info className="h-4 w-4" aria-hidden />
                  再次报名请输入相同密码；密码不可自动填写，请手动输入
                </p>
                <ErrorText message={errors.password} />
              </div>
            </div>
          </div>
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

function ControlledField({
  label,
  name,
  placeholder,
  value,
  onChange,
  error,
  type = "text",
  inputMode,
  autoComplete,
  hint,
  maxLength,
}: {
  label: string;
  name: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoComplete?: string;
  hint?: string;
  maxLength?: number;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">
        {label}
        <span className="ml-1 text-red-700">*</span>
      </span>
      <input
        id={name}
        name={name}
        type={type}
        inputMode={inputMode}
        autoComplete={autoComplete}
        placeholder={placeholder}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-3 w-full rounded-lg border border-slate-200 bg-surface-low px-4 py-4 text-base text-ink placeholder:text-muted/60 focus:border-vermilion focus:bg-surface focus:outline-none"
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

function GenderField({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  error?: string;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink">
        性别 <span className="ml-1 text-red-700">*</span>
      </legend>
      <div className="mt-3 flex gap-8">
        {["男", "女"].map((g) => (
          <label key={g} className="flex cursor-pointer items-center gap-3 text-base text-ink">
            <input
              type="radio"
              name="gender"
              value={g}
              checked={value === g}
              onChange={() => onChange(g)}
              className="h-6 w-6 border-outline text-vermilion focus:ring-vermilion"
            />
            {g}
          </label>
        ))}
      </div>
      <ErrorText message={error} />
    </fieldset>
  );
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-2 text-sm text-vermilion">{message}</p>;
}
