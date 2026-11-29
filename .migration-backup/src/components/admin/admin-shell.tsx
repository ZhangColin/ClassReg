"use client";

import {
  Bell,
  BookOpenCheck,
  Grid2X2,
  LogOut,
  QrCode,
  ScrollText,
  UserCog,
  UserRound,
  UsersRound,
} from "lucide-react";
import { clsx } from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navItems = [
  { label: "控制台", href: "/admin", icon: Grid2X2, match: ["/admin"] },
  {
    label: "班次管理",
    href: "/admin/classes",
    icon: BookOpenCheck,
    match: ["/admin/classes"],
  },
  {
    label: "学员名单",
    href: "/admin/enrollments",
    icon: UsersRound,
    match: ["/admin/enrollments", "/enrollments"],
  },
  {
    label: "通知记录",
    href: "/admin/notifications",
    icon: Bell,
    match: ["/admin/notifications"],
  },
  {
    label: "二维码",
    href: "/admin/qrcodes",
    icon: QrCode,
    match: ["/admin/qrcodes"],
  },
  {
    label: "操作日志",
    href: "/admin/logs",
    icon: ScrollText,
    match: ["/admin/logs"],
  },
  {
    label: "管理员账号",
    href: "/admin/accounts",
    icon: UserCog,
    match: ["/admin/accounts"],
  },
] as const;

function isActive(pathname: string, item: (typeof navItems)[number]) {
  if (pathname.includes("/enrollments")) {
    return item.label === "学员名单";
  }
  if (item.href === "/admin") return pathname === "/admin";
  return item.match.some((segment) => pathname.includes(segment));
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <main className="min-h-screen bg-background text-ink">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-outline-variant bg-surface-low lg:flex lg:flex-col">
        <div className="px-6 py-9">
          <p className="text-2xl font-bold text-primary">管理后台</p>
        </div>

        <nav className="flex-1 space-y-2 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "flex h-12 items-center gap-3 rounded-md px-4 text-[15px] font-medium transition",
                  active
                    ? "bg-vermilion text-white shadow-card"
                    : "text-muted hover:bg-white hover:text-primary",
                )}
              >
                <Icon aria-hidden className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-outline-variant px-6 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-primary">
              <UserRound aria-hidden className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink">教务管理员</p>
              <p className="truncate text-xs text-muted">admin@ceat.gov.cn</p>
            </div>
          </div>
          <form action="/api/admin/logout" method="post" className="mt-4">
            <button className="inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-primary">
              <LogOut aria-hidden className="h-4 w-4" />
              退出登录
            </button>
          </form>
        </div>
      </aside>

      <section className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-outline-variant bg-surface/95 px-5 backdrop-blur lg:h-20 lg:px-8">
          <div className="flex items-center gap-3 text-primary">
            <BookOpenCheck aria-hidden className="h-6 w-6" />
            <p className="text-lg font-bold">国家文化和旅游干部学院培训系统</p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/admin/notifications"
              aria-label="通知记录"
              className="hidden h-10 w-10 items-center justify-center rounded-full text-muted hover:bg-surface-low hover:text-primary sm:flex"
            >
              <Bell aria-hidden className="h-5 w-5" />
            </Link>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-vermilion text-sm font-semibold text-white">
              管
            </span>
          </div>
        </header>

        <nav
          className="sticky top-16 z-10 flex gap-2 overflow-x-auto border-b border-outline-variant bg-surface px-4 py-3 lg:hidden"
          aria-label="管理导航"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "inline-flex h-10 shrink-0 items-center gap-2 rounded-md border px-3 text-sm font-medium",
                  active
                    ? "border-vermilion bg-vermilion text-white"
                    : "border-outline-variant bg-white text-muted",
                )}
              >
                <Icon aria-hidden className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mx-auto max-w-7xl px-5 py-8 lg:px-8">{children}</div>
      </section>
    </main>
  );
}
