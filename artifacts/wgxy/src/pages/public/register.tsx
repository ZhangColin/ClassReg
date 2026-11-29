import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearch } from "wouter";
import { ArrowLeft, User, Users } from "lucide-react";
import { PublicPageShell } from "@/components/public/page-shell";
import { RegistrationForm } from "@/components/public/registration-form";
import { VisitTracker } from "@/components/public/visit-tracker";
import { canRegister } from "@/components/public/progress-status";
import { apiGet } from "@/lib/api";
import NotFound from "@/pages/not-found";

type TrainingClass = {
  id: string;
  name: string;
  status: string;
  groupEnrollmentEnabled?: boolean;
};

export default function RegisterPage() {
  const { id = "" } = useParams();
  const search = useSearch();
  const source = new URLSearchParams(search).get("source") ?? undefined;

  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-class", id],
    queryFn: () => apiGet<{ trainingClass: TrainingClass }>(`/public/classes/${id}`),
    retry: false,
  });

  if (isLoading) {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-muted">加载中…</div>
      </PublicPageShell>
    );
  }

  const trainingClass = data?.trainingClass;
  if (isError || !trainingClass || !canRegister(trainingClass.status)) return <NotFound />;

  const groupRegisterHref = source
    ? `/classes/${trainingClass.id}/group-register?${new URLSearchParams({ source }).toString()}`
    : `/classes/${trainingClass.id}/group-register`;

  return (
    <PublicPageShell>
      <VisitTracker path={`/classes/${id}/register`} classId={id} source={source} />
      <section className="border-b border-outline-variant bg-surface">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-4 py-4">
          <Link
            href={`/classes/${trainingClass.id}`}
            aria-label="返回详情"
            className="rounded-full p-2 text-muted hover:bg-surface-container hover:text-primary"
          >
            <ArrowLeft className="h-6 w-6" aria-hidden="true" />
          </Link>
          <h1 className="min-w-0 flex-1 truncate font-serif text-2xl font-bold text-primary">
            报名参加《{trainingClass.name}》
          </h1>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 pt-6">
        {trainingClass.groupEnrollmentEnabled ? (
          <div className="mb-6 overflow-hidden rounded-xl border border-slate-200 shadow-card">
            <div className="bg-surface-container px-5 py-3 text-sm font-medium text-muted">
              请选择报名方式
            </div>
            <div className="grid grid-cols-2 divide-x divide-slate-200 bg-surface">
              {/* 个人报名 — 当前页 */}
              <div className="flex flex-col items-center gap-2 border-b-2 border-vermilion bg-vermilion/5 px-6 py-5 text-center">
                <User className="h-8 w-8 text-vermilion" aria-hidden />
                <span className="font-semibold text-vermilion">个人报名</span>
                <span className="text-xs text-muted">本人单独填写报名信息</span>
                <span className="mt-1 rounded-full bg-vermilion px-3 py-0.5 text-xs font-medium text-white">
                  当前方式
                </span>
              </div>
              {/* 团体报名 — 跳转 */}
              <Link
                href={groupRegisterHref}
                className="flex flex-col items-center gap-2 px-6 py-5 text-center transition hover:bg-surface-container"
              >
                <Users className="h-8 w-8 text-primary" aria-hidden />
                <span className="font-semibold text-ink">团体报名</span>
                <span className="text-xs text-muted">上传 Excel 批量报名多人</span>
                <span className="mt-1 rounded-full border border-primary px-3 py-0.5 text-xs font-medium text-primary">
                  点击切换 →
                </span>
              </Link>
            </div>
          </div>
        ) : null}

        <RegistrationForm
          classId={trainingClass.id}
          className={trainingClass.name}
          source={source}
        />
      </section>
    </PublicPageShell>
  );
}
