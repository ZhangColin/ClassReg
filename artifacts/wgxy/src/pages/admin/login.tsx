import { LockKeyhole, ShieldCheck, UserRound, Smartphone } from "lucide-react";
import { useLocation } from "wouter";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { apiPost, ApiError } from "@/lib/api";
import { useSettings } from "@/components/public/page-shell";

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;

type Tab = "student" | "admin";

export default function AdminLoginPage() {
  const [location, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>(
    location.startsWith("/admin") ? "admin" : "student",
  );
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const { data: settingsData } = useSettings();
  const settings = settingsData?.settings ?? {};
  const siteName = settings.siteName || "国家文化和旅游干部学院培训系统";
  const footerText = settings.footerText || "© 2026 国家文化和旅游干部学院 版权所有";

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  function switchTab(next: Tab) {
    setTab(next);
    setError("");
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setPending(true);
    setError("");

    try {
      if (tab === "admin") {
        await apiPost("/admin/login", {
          username: formData.get("username"),
          password: formData.get("password"),
        });
        setPending(false);
        await queryClient.invalidateQueries({ queryKey: ["admin-session"] });
        setLocation("/admin");
      } else {
        await apiPost("/student/login", {
          mobile: formData.get("mobile"),
          password: formData.get("password"),
        });
        setPending(false);
        await queryClient.invalidateQueries({ queryKey: ["student-session"] });
        setLocation("/student");
      }
    } catch (err) {
      setPending(false);
      setError(
        err instanceof ApiError
          ? err.message
          : tab === "admin"
            ? "账号或密码错误"
            : "手机号或密码错误",
      );
    }
  }

  return (
    <main
      className="flex min-h-screen flex-col items-center justify-center px-4 py-10 text-ink"
      style={{
        backgroundColor: "#f8fbff",
        backgroundImage:
          "radial-gradient(circle at 1px 1px, rgba(111, 0, 9, 0.13) 1px, transparent 0)",
        backgroundSize: "28px 28px",
      }}
    >
      <form
        onSubmit={onSubmit}
        className="w-full max-w-[450px] overflow-hidden rounded-lg border border-outline-variant bg-surface shadow-card"
      >
        <div className="h-1.5 bg-gold" />
        <div className="px-10 pb-10 pt-12">
          <div className="flex flex-col items-center text-center">
            <img
              src={asset("ictmc-logo-source.png")}
              alt="ICTMC"
              width={76}
              height={76}
              className="h-20 w-20 object-contain"
            />
            <h1 className="mt-6 text-2xl font-bold tracking-normal">
              {siteName}
            </h1>
            <p className="mt-3 text-sm text-muted">
              {tab === "admin" ? "管理员安全登录" : "学员登录"}
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-1 rounded-md bg-surface-low p-1">
            <button
              type="button"
              onClick={() => switchTab("student")}
              className={`h-10 rounded-md text-sm font-semibold transition ${
                tab === "student"
                  ? "bg-vermilion text-white shadow-card"
                  : "text-muted hover:text-primary"
              }`}
            >
              学员登录
            </button>
            <button
              type="button"
              onClick={() => switchTab("admin")}
              className={`h-10 rounded-md text-sm font-semibold transition ${
                tab === "admin"
                  ? "bg-vermilion text-white shadow-card"
                  : "text-muted hover:text-primary"
              }`}
            >
              管理员登录
            </button>
          </div>

          {error ? (
            <p className="mt-6 rounded-md bg-vermilion-soft px-3 py-2 text-sm font-medium text-primary">
              {error}
            </p>
          ) : null}

          {tab === "admin" ? (
            <label className="mt-6 block">
              <span className="text-sm font-medium text-ink">账号</span>
              <span className="mt-2 flex h-12 items-center gap-3 rounded-md border border-outline-variant bg-background px-4 focus-within:border-vermilion focus-within:bg-white">
                <UserRound aria-hidden className="h-5 w-5 text-outline" />
                <input
                  name="username"
                  aria-label="账号"
                  className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-outline"
                  placeholder="请输入管理员账号"
                  autoComplete="username"
                />
              </span>
            </label>
          ) : (
            <label className="mt-6 block">
              <span className="text-sm font-medium text-ink">手机号</span>
              <span className="mt-2 flex h-12 items-center gap-3 rounded-md border border-outline-variant bg-background px-4 focus-within:border-vermilion focus-within:bg-white">
                <Smartphone aria-hidden className="h-5 w-5 text-outline" />
                <input
                  name="mobile"
                  aria-label="手机号"
                  inputMode="numeric"
                  className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-outline"
                  placeholder="请输入报名时填写的手机号"
                  autoComplete="username"
                />
              </span>
            </label>
          )}

          <label className="mt-5 block">
            <span className="text-sm font-medium text-ink">密码</span>
            <span className="mt-2 flex h-12 items-center gap-3 rounded-md border border-outline-variant bg-background px-4 focus-within:border-vermilion focus-within:bg-white">
              <LockKeyhole aria-hidden className="h-5 w-5 text-outline" />
              <input
                name="password"
                aria-label="密码"
                type="password"
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-outline"
                placeholder={tab === "admin" ? "请输入密码" : "请输入报名时设置的登录密码"}
                autoComplete="current-password"
              />
            </span>
          </label>

          <button
            type="submit"
            disabled={pending || !isHydrated}
            aria-busy={pending || !isHydrated}
            className="mt-8 h-12 w-full rounded-md bg-vermilion text-sm font-semibold text-white shadow-card transition hover:bg-vermilion-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pending ? "登录中" : "登录"}
          </button>

          {tab === "student" ? (
            <p className="mt-4 text-center text-xs text-muted">
              还没有账号？请先在培训详情页报名，报名时即可设置登录密码。
            </p>
          ) : null}
        </div>

        <div className="flex items-center justify-center gap-2 border-t border-outline-variant bg-surface-low px-4 py-5 text-sm text-muted">
          <ShieldCheck aria-hidden className="h-4 w-4 text-primary" />
          国家级政务系统安全认证
        </div>
      </form>
      <p className="mt-10 text-sm text-muted">{footerText}</p>
    </main>
  );
}
