import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { BookOpenCheck, GraduationCap, Home, UserRound } from "lucide-react";
import { apiGet } from "@/lib/api";

export type SiteSettings = {
  siteName?: string;
  siteSubtitle?: string;
  logoUrl?: string;
  contactPhone?: string;
  contactAddress?: string;
  footerText?: string;
};

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;
const DEFAULT_LOGO = asset("ictmc-logo-source.png");

export function useSettings() {
  return useQuery({
    queryKey: ["public-settings"],
    queryFn: () => apiGet<{ settings: SiteSettings }>("/public/settings"),
    staleTime: 5 * 60 * 1000,
  });
}

export function PublicPageShell({
  children,
  showMobileNav = false,
}: {
  children: React.ReactNode;
  showMobileNav?: boolean;
}) {
  const { data } = useSettings();
  const settings = data?.settings ?? {};
  const siteName = settings.siteName || "国家文化和旅游干部学院培训系统";
  const logoUrl = settings.logoUrl || DEFAULT_LOGO;
  const contactPhone = settings.contactPhone || "010-8440XXXX";
  const contactAddress = settings.contactAddress || "北京市朝阳区惠新北里甲1号";
  const footerText = settings.footerText || "© 2026 国家文化和旅游干部学院 版权所有";

  return (
    <main className="min-h-screen bg-background text-ink">
      <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-3 md:px-6">
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-3" aria-label="返回培训列表">
            <img
              src={logoUrl}
              alt="文干院标识"
              width={42}
              height={42}
              className="h-10 w-10 rounded object-contain mix-blend-multiply"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = DEFAULT_LOGO;
              }}
            />
            <span className="truncate font-serif text-base font-bold leading-tight text-primary sm:text-lg md:text-xl">
              {siteName}
            </span>
          </Link>
          <Link
            href="/login"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-outline-variant px-3 py-1.5 text-sm font-medium text-muted transition hover:border-vermilion hover:text-primary"
          >
            <UserRound aria-hidden className="h-4 w-4" />
            学员登录
          </Link>
        </div>
      </header>

      <div className={showMobileNav ? "pb-20 md:pb-0" : ""}>{children}</div>

      <footer className="border-t border-outline-variant bg-surface-container px-4 py-8 text-center text-sm text-muted">
        <p>{footerText}</p>
        {contactPhone ? <p className="mt-3">联系电话：{contactPhone}</p> : null}
        {contactAddress ? <p className="mt-3">学院地址：{contactAddress}</p> : null}
      </footer>

      {showMobileNav ? <MobileNav /> : null}
    </main>
  );
}

function MobileNav() {
  const items = [
    ["培训列表", "/", Home],
    ["我的报名", "/", BookOpenCheck],
    ["学习档案", "/", GraduationCap],
    ["个人中心", "/", UserRound],
  ] as const;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-outline-variant bg-surface px-2 py-1.5 shadow-card md:hidden"
      aria-label="移动端导航"
    >
      {items.map(([label, href, Icon], index) => (
        <Link
          key={label}
          href={href}
          className={`flex flex-col items-center gap-1 rounded-lg py-1.5 text-xs ${
            index === 0 ? "text-primary" : "text-muted"
          }`}
        >
          <Icon
            className={`h-5 w-5 ${index === 0 ? "text-vermilion" : "text-outline"}`}
            aria-hidden="true"
          />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
