import {
  Bell,
  BookOpenCheck,
  Grid2X2,
  LogOut,
  PenLine,
  QrCode,
  ScrollText,
  Settings2,
  UserCog,
  UserRound,
  UsersRound,
} from "lucide-react";
import { clsx } from "clsx";
import { Link, useLocation } from "wouter";
import { apiPost } from "@/lib/api";
import { useSettings } from "@/components/public/page-shell";

const navItems = [
  { label: "控制台", href: "/admin", icon: Grid2X2 },
  { label: "班次管理", href: "/admin/classes", icon: BookOpenCheck },
  { label: "培训申请", href: "/admin/training-requests", icon: PenLine },
  { label: "学员名单", href: "/admin/enrollments", icon: UsersRound },
  { label: "通知记录", href: "/admin/notifications", icon: Bell },
  { label: "二维码", href: "/admin/qrcodes", icon: QrCode },
  { label: "操作日志", href: "/admin/logs", icon: ScrollText },
  { label: "全站设置", href: "/admin/settings", icon: Settings2 },
  { label: "管理员账号", href: "/admin/accounts", icon: UserCog },
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname.startsWith(href);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [pathname, setLocation] = useLocation();
  const { data: settingsData } = useSettings();
  const siteName = settingsData?.settings?.siteName || "国家文化和旅游干部学院培训系统";

  async function logout() {
    try {
      await apiPost("/admin/logout");
    } finally {
      setLocation("/admin/login");
    }
  }

  return (
    <main className="min-h-screen bg-background text-ink">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-outline-variant bg-surface-low lg:flex lg:flex-col">
        <div className="px-5 py-7">
          <p className="text-lg font-bold text-primary">管理后台</p>
          <p className="mt-1 text-xs text-muted">{siteName}</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "flex h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition",
                  active
                    ? "bg-vermilion text-white shadow-card"
                    : "text-muted hover:bg-white hover:text-primary",
                )}
              >
                <Icon aria-hidden className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-outline-variant px-5 py-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-primary">
              <UserRound aria-hidden className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">教务管理员</p>
              <p className="truncate text-xs text-muted">admin@ceat.gov.cn</p>
            </div>
          </div>
          <button
            type="button"
            onClick={logout}
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-primary"
          >
            <LogOut aria-hidden className="h-4 w-4" />
            退出登录
          </button>
        </div>
      </aside>

      {/* Main content */}
      <section className="lg:pl-60">
        {/* Top header */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-outline-variant bg-surface/95 px-4 backdrop-blur lg:h-16 lg:px-8">
          <div className="flex min-w-0 items-center gap-2 text-primary">
            <BookOpenCheck aria-hidden className="h-5 w-5 shrink-0" />
            <p className="truncate text-base font-bold">{siteName}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/notifications"
              aria-label="通知记录"
              className="hidden h-9 w-9 items-center justify-center rounded-full text-muted hover:bg-surface-low hover:text-primary sm:flex"
            >
              <Bell aria-hidden className="h-5 w-5" />
            </Link>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-vermilion text-sm font-semibold text-white">
              管
            </span>
          </div>
        </header>

        {/* Mobile horizontal nav */}
        <nav
          className="sticky top-14 z-10 flex gap-1.5 overflow-x-auto border-b border-outline-variant bg-surface px-3 py-2 lg:hidden"
          aria-label="管理导航"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md border px-3 text-xs font-medium",
                  active
                    ? "border-vermilion bg-vermilion text-white"
                    : "border-outline-variant bg-white text-muted",
                )}
              >
                <Icon aria-hidden className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mx-auto max-w-7xl px-4 py-6 lg:px-8 lg:py-8">{children}</div>
      </section>
    </main>
  );
}
