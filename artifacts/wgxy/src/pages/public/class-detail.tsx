import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearch } from "wouter";
import { ArrowLeft, Banknote, BookOpenText, CalendarDays, Tags, UsersRound } from "lucide-react";
import { canRegister, statusLabel } from "@/components/public/progress-status";
import { PublicPageShell, useSettings } from "@/components/public/page-shell";
import { VisitTracker } from "@/components/public/visit-tracker";
import { apiGet } from "@/lib/api";
import NotFound from "@/pages/not-found";

const asset = (name: string) => `${import.meta.env.BASE_URL}assets/${name}`;

type TrainingClass = {
  id: string;
  name: string;
  category: string;
  theme: string;
  status: string;
  targetAudience: string;
  description: string;
  courseDirection: string;
  syllabus?: string | null;
  paymentInfo?: string | null;
  fee?: string | null;
  currentFormalCount: number;
  minOpenCount: number;
  maxFormalCount: number;
  location?: string | null;
  contactName: string;
  contactPhone: string;
  plannedStartTime?: string | null;
  enrollmentEndTime?: string | null;
  groupEnrollmentEnabled?: boolean;
};

export default function ClassDetailPage() {
  const { id = "" } = useParams();
  const search = useSearch();
  const searchParams = new URLSearchParams(search);
  const source = searchParams.get("source") ?? undefined;
  const from = searchParams.get("from") ?? undefined;
  const { data: settingsData } = useSettings();
  const defaultLocation = settingsData?.settings?.contactAddress || "国家文化和旅游干部学院";

  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-class", id],
    queryFn: () => apiGet<{ trainingClass: TrainingClass }>(`/public/classes/${id}`),
    retry: false,
  });

  if (isLoading) {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-[1200px] px-4 py-16 text-center text-muted">加载中…</div>
      </PublicPageShell>
    );
  }

  if (isError || !data?.trainingClass) return <NotFound />;

  const trainingClass = data.trainingClass;
  const registerable = canRegister(trainingClass.status);

  const registerHref = source
    ? `/classes/${trainingClass.id}/register?${new URLSearchParams({ source }).toString()}`
    : `/classes/${trainingClass.id}/register`;

  const groupRegisterHref = source
    ? `/classes/${trainingClass.id}/group-register?${new URLSearchParams({ source }).toString()}`
    : `/classes/${trainingClass.id}/group-register`;

  const backHref = from === "student" ? "/student" : "/";
  const backLabel = from === "student" ? "返回个人中心" : "返回";

  const paymentDisplay = trainingClass.paymentInfo || trainingClass.fee || null;

  return (
    <PublicPageShell>
      <VisitTracker path={`/classes/${id}`} classId={id} source={source} />

      <section className="mx-auto max-w-[1200px] px-4 py-5 md:px-6">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-vermilion-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          {backLabel}
        </Link>
      </section>

      <main className="mx-auto grid max-w-[1200px] gap-8 px-4 pb-28 md:px-6 lg:grid-cols-[1fr_340px] lg:pb-12">
        <div className="space-y-8">
          {/* 标题 + 标签 */}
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

          {/* 移动端联系+报名卡（桌面端隐藏） */}
          <div className="lg:hidden">
            <ContactCard trainingClass={trainingClass} />
          </div>

          {/* 封面图 */}
          <div className="relative h-56 overflow-hidden rounded-xl border border-slate-200 shadow-card md:h-72">
            <img
              src={asset("academy-hero.jpg")}
              alt="国家文化和旅游干部学院培训空间"
              className="absolute inset-0 h-full w-full object-cover"
            />
          </div>

          {/* 时间与地点 */}
          <InfoSection icon={<CalendarDays className="h-6 w-6" />} title="时间与地点">
            <InfoLine label="培训时间" value={formatRange(trainingClass.plannedStartTime, trainingClass.enrollmentEndTime)} />
            <InfoLine label="培训地点" value={trainingClass.location || defaultLocation} />
          </InfoSection>

          {/* 培训大纲 */}
          <InfoSection icon={<BookOpenText className="h-6 w-6" />} title="培训大纲">
            {trainingClass.syllabus ? (
              <p className="whitespace-pre-wrap leading-8">{trainingClass.syllabus}</p>
            ) : (
              <>
                <TimelineItem index="01" title="政策解读与宏观视野" body={trainingClass.courseDirection} />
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
              </>
            )}
          </InfoSection>

          {/* 缴费方式（有内容才显示） */}
          {paymentDisplay ? (
            <InfoSection icon={<Banknote className="h-6 w-6" />} title="缴费方式">
              <p className="whitespace-pre-wrap leading-8">{paymentDisplay}</p>
            </InfoSection>
          ) : null}

          {/* 培训对象 */}
          <InfoSection icon={<UsersRound className="h-6 w-6" />} title="培训对象">
            <p>{trainingClass.targetAudience}</p>
            <p>{trainingClass.description}</p>
          </InfoSection>
        </div>

        {/* 桌面端侧边栏（移动端隐藏） */}
        <aside className="hidden lg:block lg:sticky lg:top-6 lg:self-start">
          <ContactCard
            trainingClass={trainingClass}
            registerHref={registerHref}
            groupRegisterHref={groupRegisterHref}
            registerable={registerable}
          />
        </aside>
      </main>

      {/* 移动端底部固定报名栏 */}
      <div className="fixed bottom-0 left-0 right-0 z-50 border-t border-slate-200 bg-white px-4 py-3 shadow-lg lg:hidden">
        {registerable ? (
          trainingClass.groupEnrollmentEnabled ? (
            <div className="flex gap-2">
              <Link
                href={registerHref}
                className="flex-1 rounded bg-vermilion px-3 py-3.5 text-center text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark"
              >
                个人报名
              </Link>
              <Link
                href={groupRegisterHref}
                className="flex-1 rounded border border-vermilion px-3 py-3.5 text-center text-sm font-semibold text-vermilion hover:bg-vermilion/5"
              >
                团体报名
              </Link>
            </div>
          ) : (
            <Link
              href={registerHref}
              className="block w-full rounded bg-vermilion px-5 py-3.5 text-center text-base font-semibold text-white shadow-card hover:bg-vermilion-dark"
            >
              立即报名
            </Link>
          )
        ) : (
          <span className="block w-full rounded bg-surface-container px-5 py-3.5 text-center text-base font-semibold text-muted">
            当前不可报名
          </span>
        )}
      </div>
    </PublicPageShell>
  );
}

function ContactCard({
  trainingClass,
  registerHref,
  groupRegisterHref,
  registerable,
}: {
  trainingClass: TrainingClass;
  registerHref?: string;
  groupRegisterHref?: string;
  registerable?: boolean;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-surface p-6 shadow-card">
      <div className="rounded border border-outline-variant bg-[#fdfcf8] p-4 text-center text-sm text-muted">
        <p className="font-medium text-ink">报名咨询</p>
        <p className="mt-1">{trainingClass.contactName}</p>
        <p>{trainingClass.contactPhone}</p>
      </div>
      {registerHref !== undefined && (
        <div className="mt-6 flex flex-col gap-3">
          {registerable ? (
            <Link
              href={registerHref}
              className="block rounded bg-vermilion px-5 py-3 text-center font-semibold text-white shadow-card hover:bg-vermilion-dark"
            >
              {trainingClass.groupEnrollmentEnabled ? "个人报名" : "立即报名"}
            </Link>
          ) : (
            <span className="block rounded bg-surface-container px-5 py-3 text-center font-semibold text-muted">
              当前不可报名
            </span>
          )}
          {registerable && trainingClass.groupEnrollmentEnabled && groupRegisterHref ? (
            <Link
              href={groupRegisterHref}
              className="block rounded border border-vermilion px-5 py-3 text-center font-semibold text-vermilion hover:bg-vermilion/5"
            >
              团体报名
            </Link>
          ) : null}
        </div>
      )}
    </div>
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

function TimelineItem({ index, title, body }: { index: string; title: string; body: string }) {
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

function formatRange(start?: string | null, end?: string | null) {
  const s = start ? new Date(start) : null;
  const e = end ? new Date(end) : null;
  if (!s && !e) return "具体时间另行通知";
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  if (s && e) return `${formatter.format(s)} - ${formatter.format(e)}`;
  return formatter.format((s ?? e) as Date);
}
