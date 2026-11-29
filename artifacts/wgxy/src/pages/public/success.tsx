import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "wouter";
import { BellRing, CheckCircle2 } from "lucide-react";
import { ProgressBar } from "@/components/public/progress-bar";
import { PublicPageShell } from "@/components/public/page-shell";
import { apiGet } from "@/lib/api";
import NotFound from "@/pages/not-found";

type Enrollment = {
  id: string;
  status: string;
  className: string;
  mobile: string;
  createdAt: string;
  trainingClass: {
    currentFormalCount: number;
    maxFormalCount: number;
    minOpenCount: number;
  };
};

export default function SuccessPage() {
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
  if (isError || !enrollment || enrollment.status !== "FORMAL") return <NotFound />;

  const capacity =
    enrollment.trainingClass.maxFormalCount || enrollment.trainingClass.minOpenCount;

  return (
    <PublicPageShell>
      <section className="mx-auto max-w-2xl px-4 py-10">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-surface shadow-card">
          <div className="border-b border-outline-variant px-6 py-10 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-vermilion text-white shadow-card">
              <CheckCircle2 className="h-12 w-12" aria-hidden="true" />
            </div>
            <h1 className="mt-8 font-serif text-3xl font-bold text-primary">报名成功</h1>
            <p className="mt-3 text-muted">您的培训报名信息已成功提交</p>
          </div>

          <div className="space-y-6 px-6 py-8">
            <Detail label="报名班次" value={enrollment.className} />
            <Detail label="报名编号" value={formatCode(enrollment.id)} mono />
            <Detail label="提交时间" value={formatDate(enrollment.createdAt)} />
            <Detail label="学员手机" value={maskMobile(enrollment.mobile)} />

            <div className="rounded-lg bg-surface-container p-5">
              <ProgressBar
                value={enrollment.trainingClass.currentFormalCount}
                max={capacity}
                label="当前报名情况"
              />
              <div className="mt-5 flex gap-2 text-sm leading-6 text-muted">
                <BellRing className="mt-0.5 h-4 w-4 text-primary" aria-hidden="true" />
                <p>学院将尽快进行资格审核，并在开班前发送正式开班通知，请保持手机畅通。</p>
              </div>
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

function Detail({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="border-b border-slate-200 pb-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-2 text-lg text-ink ${mono ? "font-mono" : ""}`}>{value}</p>
    </div>
  );
}

function formatCode(id: string) {
  return `BJ-2026-${id.slice(-6).toUpperCase()}`;
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(date));
}

function maskMobile(mobile: string) {
  return mobile.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2");
}
