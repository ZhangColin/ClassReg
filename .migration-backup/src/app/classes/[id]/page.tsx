import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpenText, CalendarDays, Tags, UsersRound } from "lucide-react";
import { ProgressBar } from "@/components/public/progress-bar";
import { canRegister, statusLabel } from "@/components/public/progress-status";
import { PublicPageShell } from "@/components/public/page-shell";
import { VisitTracker } from "@/components/public/visit-tracker";
import { prisma } from "@/lib/db";
import { getPublicClass } from "@/server/classes";

export default async function ClassDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ source?: string }>;
}) {
  const { id } = await params;
  const query = (await searchParams) ?? {};
  const trainingClass = await getPublicClass(prisma, id);
  if (!trainingClass) notFound();

  const registerable = canRegister(trainingClass.status);
  const capacity = trainingClass.maxFormalCount || trainingClass.minOpenCount;
  const registerHref = query.source
    ? `/classes/${trainingClass.id}/register?${new URLSearchParams({
        source: query.source,
      }).toString()}`
    : `/classes/${trainingClass.id}/register`;

  return (
    <PublicPageShell>
      <VisitTracker path={`/classes/${id}`} classId={id} source={query.source} />
      <section className="mx-auto max-w-[1200px] px-4 py-5 md:px-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-vermilion-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回
        </Link>
      </section>

      <main className="mx-auto grid max-w-[1200px] gap-8 px-4 pb-24 md:px-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-10">
          <section>
            <div className="flex flex-wrap items-center gap-3">
              <Chip>{trainingClass.category}</Chip>
              <Chip tone="gold">{statusLabel(trainingClass.status)}</Chip>
              <span className="inline-flex items-center gap-1 text-sm text-muted">
                <Tags className="h-4 w-4" aria-hidden="true" />
                {trainingClass.theme}
              </span>
            </div>
            <h1 className="mt-4 font-serif text-3xl font-bold leading-tight text-primary md:text-5xl">
              {trainingClass.name}
            </h1>
          </section>

          <div className="relative h-64 overflow-hidden rounded-xl border border-slate-200 shadow-card md:h-80">
            <Image
              src="/assets/academy-hero.jpg"
              alt="国家文化和旅游干部学院培训空间"
              fill
              className="object-cover"
              priority
            />
          </div>

          <InfoSection icon={<UsersRound className="h-6 w-6" />} title="培训对象">
            <p>{trainingClass.targetAudience}</p>
            <p>{trainingClass.description}</p>
          </InfoSection>

          <InfoSection icon={<CalendarDays className="h-6 w-6" />} title="时间与地点">
            <InfoLine label="培训时间" value={formatRange(trainingClass.plannedStartTime, trainingClass.enrollmentEndTime)} />
            <InfoLine label="培训地点" value={trainingClass.location ?? "国家文化和旅游干部学院"} />
          </InfoSection>

          <InfoSection icon={<BookOpenText className="h-6 w-6" />} title="培训大纲">
            <TimelineItem
              index="01"
              title="政策解读与宏观视野"
              body={trainingClass.courseDirection}
            />
            <TimelineItem
              index="02"
              title="实践案例与交流研讨"
              body="围绕行业重点工作组织案例分析、专题研讨与经验分享。"
            />
            <TimelineItem
              index="03"
              title="结业反馈与成果转化"
              body="形成培训反馈与学习成果，支撑后续业务实践。"
            />
          </InfoSection>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-xl border border-slate-200 bg-surface p-6 shadow-card">
            <ProgressBar
              value={trainingClass.currentFormalCount}
              max={capacity}
              label="报名进度"
            />
            <p className="mt-4 text-sm text-muted">
              名额有限，额满即止。达到 {trainingClass.minOpenCount} 人后学院将推进开班确认。
            </p>
            <div className="mt-6 rounded border border-outline-variant bg-[#fdfcf8] p-4 text-center text-sm text-muted">
              <p className="font-medium text-ink">报名咨询</p>
              <p className="mt-1">{trainingClass.contactName}</p>
              <p>{trainingClass.contactPhone}</p>
            </div>
            {registerable ? (
              <Link
                href={registerHref}
                prefetch={false}
                className="mt-6 block rounded bg-vermilion px-5 py-3 text-center font-semibold text-white shadow-card hover:bg-vermilion-dark"
              >
                立即报名
              </Link>
            ) : (
              <span className="mt-6 block rounded bg-surface-container px-5 py-3 text-center font-semibold text-muted">
                当前不可报名
              </span>
            )}
          </div>
        </aside>
      </main>

    </PublicPageShell>
  );
}

function Chip({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "neutral" | "gold";
}) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium ${
        tone === "gold" ? "bg-gold text-gold-dark" : "bg-surface-container text-muted"
      }`}
    >
      {children}
    </span>
  );
}

function InfoSection({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 border-t-4 border-t-gold bg-surface p-6 shadow-card md:p-8">
      <div className="mb-6 flex items-center gap-3 text-primary">
        {icon}
        <h2 className="font-serif text-2xl font-semibold text-ink">{title}</h2>
      </div>
      <div className="space-y-4 text-base leading-8 text-muted">{children}</div>
    </section>
  );
}

function InfoLine({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-ink">{value}</p>
    </div>
  );
}

function TimelineItem({
  index,
  title,
  body,
}: {
  index: string;
  title: string;
  body: string;
}) {
  return (
    <div className="grid grid-cols-[36px_1fr] gap-4">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-container text-xs font-semibold text-muted">
        {index}
      </span>
      <div>
        <h3 className="font-semibold text-ink">{title}</h3>
        <p className="mt-1 text-sm leading-7">{body}</p>
      </div>
    </div>
  );
}

function formatRange(start?: Date | null, end?: Date | null) {
  if (!start && !end) return "具体时间另行通知";
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  if (start && end) return `${formatter.format(start)} - ${formatter.format(end)}`;
  return formatter.format((start ?? end) as Date);
}
