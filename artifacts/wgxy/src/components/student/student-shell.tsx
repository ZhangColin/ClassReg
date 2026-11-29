import { BookOpenCheck, LogOut, UserRound } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { apiPost } from "@/lib/api";
import { useSettings } from "@/components/public/page-shell";
import { useStudentSession } from "@/components/student/require-student";

export function StudentShell({ children }: { children: React.ReactNode }) {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const { data: settingsData } = useSettings();
  const siteName =
    settingsData?.settings?.siteName || "国家文化和旅游干部学院培训系统";
  const { data } = useStudentSession();
  const session = data?.session ?? null;

  async function logout() {
    try {
      await apiPost("/student/logout");
    } finally {
      await queryClient.invalidateQueries({ queryKey: ["student-session"] });
      setLocation("/login");
    }
  }

  return (
    <main className="min-h-screen bg-background text-ink">
      <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-[960px] items-center justify-between gap-3 px-4 py-3 md:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2 text-primary">
            <BookOpenCheck aria-hidden className="h-5 w-5 shrink-0" />
            <span className="truncate font-serif text-base font-bold sm:text-lg">
              {siteName}
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-sm text-muted sm:flex">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-vermilion text-xs font-semibold text-white">
                <UserRound aria-hidden className="h-4 w-4" />
              </span>
              {session?.name || session?.mobile || "学员"}
            </span>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-1.5 rounded-md border border-outline-variant px-3 py-1.5 text-sm font-medium text-muted transition hover:border-vermilion hover:text-primary"
            >
              <LogOut aria-hidden className="h-4 w-4" />
              退出登录
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[960px] px-4 py-6 md:px-6 md:py-8">
        {children}
      </div>
    </main>
  );
}
