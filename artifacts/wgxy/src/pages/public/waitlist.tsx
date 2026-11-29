import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "wouter";
import { Hourglass } from "lucide-react";
import { PublicPageShell } from "@/components/public/page-shell";
import { apiGet } from "@/lib/api";
import NotFound from "@/pages/not-found";

type Enrollment = { id: string; status: string; className: string };

export default function WaitlistPage() {
  const { id = "" } = useParams();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-enrollment", id],
    queryFn: () => apiGet<{ enrollment: Enrollment }>(`/public/enrollments/${id}`),
    retry: false,
  });

  if (isLoading) {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-2xl px-4 py-16 text-center text-muted">加载中…</div>
      </PublicPageShell>
    );
  }

  const enrollment = data?.enrollment;
  if (isError || !enrollment || enrollment.status !== "WAITLIST") return <NotFound />;

  return (
    <PublicPageShell>
      <section className="mx-auto max-w-2xl px-4 py-10">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-card">
          <div className="border-b border-outline-variant px-6 py-10 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gold text-gold-dark shadow-card">
              <Hourglass className="h-12 w-12" aria-hidden="true" />
            </div>
            <h1 className="mt-8 font-serif text-3xl font-bold text-primary">已进入候补名单</h1>
            <p className="mt-3 text-muted">您的信息已提交，学院将按规则处理候补名额</p>
          </div>

          <div className="space-y-6 px-6 py-8">
            <div className="rounded-lg bg-surface-container p-5 text-sm leading-7 text-muted">
              <p className="font-semibold text-ink">{enrollment.className}</p>
              <p className="mt-3">
                该班次正式名额已满，您的信息已进入候补名单。如有名额释放或学院增开班次，将另行通知。
              </p>
            </div>
            <Link
              href="/"
              className="block rounded bg-vermilion px-5 py-4 text-center font-semibold text-white hover:bg-vermilion-dark"
            >
              返回首页
            </Link>
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
