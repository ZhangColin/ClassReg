import { notFound } from "next/navigation";
import { PublicPageShell } from "@/components/public/page-shell";
import { prisma } from "@/lib/db";

export default async function NoticePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const enrollment = await prisma.enrollment.findUnique({
    where: { noticeToken: token },
    include: { trainingClass: true },
  });
  if (!enrollment) notFound();

  return (
    <PublicPageShell>
      <section className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded border border-slate-200 bg-white p-6">
          <p className="text-sm font-medium text-pine">开班通知详情</p>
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

function formatNullable(date: Date | null) {
  if (!date) return "以后续通知为准";
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  })
    .format(date)
    .replace(/\//g, "-");
}
