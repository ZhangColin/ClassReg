import Image from "next/image";
import Link from "next/link";
import { BookOpenCheck, GraduationCap, Home, UserRound } from "lucide-react";

export function PublicPageShell({
  children,
  showMobileNav = false,
}: {
  children: React.ReactNode;
  showMobileNav?: boolean;
}) {
  return (
    <main className="min-h-screen bg-background text-ink">
      <header className="border-b border-outline-variant bg-surface">
        <div className="mx-auto flex max-w-[1200px] items-center gap-3 px-4 py-3 md:px-6">
          <Link href="/" className="flex items-center gap-3" aria-label="返回培训列表">
            <Image
              src="/assets/ictmc-logo-source.png"
              alt="文干院标识"
              width={42}
              height={42}
              className="h-10 w-10 rounded object-contain mix-blend-multiply"
              priority
            />
            <span className="font-serif text-lg font-bold leading-tight text-primary md:text-xl">
              国家文化和旅游干部学院培训系统
            </span>
          </Link>
        </div>
      </header>
      {children}
      <footer className="border-t border-outline-variant bg-surface-container px-4 py-8 text-center text-sm text-muted">
        <p>© 2026 国家文化和旅游干部学院 版权所有</p>
        <p className="mt-3">联系电话：010-8440XXXX</p>
        <p className="mt-3">学院地址：北京市朝阳区惠新北里甲1号</p>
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
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 rounded-t-xl border border-outline-variant bg-surface px-2 py-2 shadow-card md:hidden"
      aria-label="移动端导航"
    >
      {items.map(([label, href, Icon], index) => (
        <Link
          key={label}
          href={href}
          className={`flex flex-col items-center gap-1 rounded-lg px-2 py-1.5 text-xs ${
            index === 0 ? "bg-gold text-gold-dark" : "text-ink"
          }`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
