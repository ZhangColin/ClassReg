import { useQuery } from "@tanstack/react-query";
import { useParams } from "wouter";
import { PublicPageShell } from "@/components/public/page-shell";
import { apiGet } from "@/lib/api";
import NotFound from "@/pages/not-found";

type TrainingClass = {
  plannedStartTime: string | null;
  checkinTime: string | null;
  location: string | null;
  contactName: string;
  contactPhone: string;
  checkinNotice: string | null;
};

type Enrollment = {
  className: string;
  trainingClass: TrainingClass;
};

export default function NoticePage() {
  const { token = "" } = useParams();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-notice", token],
    queryFn: () => apiGet<{ enrollment: Enrollment }>(`/public/notice/${token}`),
    retry: false,
  });

  if (isLoading) {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-3xl px-4 py-16 text-center text-muted">加载中…</div>
      </PublicPageShell>
    );
  }

  const enrollment = data?.enrollment;
  if (isError || !enrollment) return <NotFound />;

  return (
    <PublicPageShell>
      <section className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded border border-slate-200 bg-white p-6">
          <p className="text-sm font-medium text-primary">开班通知详情</p>
          <h1 className="mt-3 text-2xl font-semibold">{enrollment.className}</h1>
          <dl className="mt-6 grid gap-4 md:grid-cols-2">
            <NoticeInfo label="计划开班时间" value={formatNullable(enrollment.trainingClass.plannedStartTime)} />
            <NoticeInfo label="报到时间" value={formatNullable(enrollment.trainingClass.checkinTime)} />
            <NoticeInfo label="培训地点" value={enrollment.trainingClass.location ?? "以后续通知为准"} />
            <NoticeInfo
              label="联系人"
              value={`${enrollment.trainingClass.contactName} ${enrollment.trainingClass.contactPhone}`}
            />
          </dl>
          <p className="mt-6 leading-7 text-slate-700">
            {enrollment.trainingClass.checkinNotice ?? "请保持手机畅通，按学院后续通知要求报到。"}
          </p>
        </div>
      </section>
    </PublicPageShell>
  );
}

function NoticeInfo({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-slate-500">{label}</dt>
      <dd className="mt-1">{value}</dd>
    </div>
  );
}

function formatNullable(date: string | null) {
  if (!date) return "以后续通知为准";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(new Date(date))
    .replace(/\//g, "-");
}
