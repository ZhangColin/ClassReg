"use client";

import { LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setPending(true);
    setError("");

    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: formData.get("username"),
        password: formData.get("password"),
      }),
    });

    setPending(false);

    if (!response.ok) {
      const result = (await response.json()) as { message?: string };
      setError(result.message ?? "账号或密码错误");
      return;
    }

    router.push("/admin");
    router.refresh();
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
        <div className="px-10 pb-10 pt-14">
          <div className="flex flex-col items-center text-center">
            <Image
              src="/assets/ictmc-logo-source.png"
              alt="ICTMC"
              width={76}
              height={76}
              priority
              className="h-20 w-20 object-contain"
            />
            <h1 className="mt-6 text-2xl font-bold tracking-normal">
              文干院培训报名管理系统
            </h1>
            <p className="mt-3 text-sm text-muted">管理员安全登录</p>
          </div>

          {error ? (
            <p className="mt-6 rounded-md bg-vermilion-soft px-3 py-2 text-sm font-medium text-primary">
              {error}
            </p>
          ) : null}

          <label className="mt-8 block">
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

          <label className="mt-5 block">
            <span className="text-sm font-medium text-ink">密码</span>
            <span className="mt-2 flex h-12 items-center gap-3 rounded-md border border-outline-variant bg-background px-4 focus-within:border-vermilion focus-within:bg-white">
              <LockKeyhole aria-hidden className="h-5 w-5 text-outline" />
              <input
                name="password"
                aria-label="密码"
                type="password"
                className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-outline"
                placeholder="请输入密码"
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
        </div>

        <div className="flex items-center justify-center gap-2 border-t border-outline-variant bg-surface-low px-4 py-5 text-sm text-muted">
          <ShieldCheck aria-hidden className="h-4 w-4 text-primary" />
          国家级政务系统安全认证
        </div>
      </form>
      <p className="mt-10 text-sm text-muted">
        © 2026 国家文化和旅游干部学院 版权所有
      </p>
    </main>
  );
}
