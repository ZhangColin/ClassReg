import { Link } from "wouter";
import { CalendarDays, MapPin } from "lucide-react";
import { ProgressBar } from "./progress-bar";
import { canRegister, statusLabel, statusTone } from "./progress-status";
import { useSettings } from "./page-shell";

type ClassCardProps = {
  trainingClass: {
    id: string;
    name: string;
    category: string;
    theme: string;
    targetAudience: string;
    currentFormalCount: number;
    currentWaitlistCount: number;
    minOpenCount: number;
    maxFormalCount: number;
    status: string;
    enrollmentStartTime?: string | Date | null;
    enrollmentEndTime?: string | Date | null;
    plannedStartTime?: string | Date | null;
    location?: string | null;
  };
  source?: string;
};

function withSource(path: string, source?: string) {
  if (!source) return path;
  const params = new URLSearchParams({ source });
  return `${path}?${params.toString()}`;
}

export function ClassCard({ trainingClass, source }: ClassCardProps) {
  const { data: settingsData } = useSettings();
  const defaultLocation = settingsData?.settings?.contactAddress || "国家文化和旅游干部学院";
  const registerable = canRegister(trainingClass.status);
  const tone = statusTone(trainingClass.status);
  const capacity = trainingClass.maxFormalCount || trainingClass.minOpenCount;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded border border-slate-200 bg-surface shadow-card transition hover:-translate-y-0.5 hover:shadow-lg">
      <div className="h-1 bg-gold" />
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="border border-outline-variant bg-surface px-2.5 py-1 text-xs text-muted">
              {trainingClass.category}
            </span>
            <span className="border border-outline-variant bg-surface px-2.5 py-1 text-xs text-muted">
              {trainingClass.theme}
            </span>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              tone === "open"
                ? "bg-gold text-gold-dark"
                : tone === "closed"
                  ? "bg-surface-container text-muted"
                  : "bg-vermilion-soft text-primary"
            }`}
          >
            {statusLabel(trainingClass.status)}
          </span>
        </div>

        <h2 className="mt-5 font-serif text-xl font-semibold leading-7 text-ink group-hover:text-primary">
          {trainingClass.name}
        </h2>
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-muted">
          {trainingClass.targetAudience}
        </p>

        <div className="mt-5 space-y-3 text-sm text-muted">
          <p className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-outline" aria-hidden="true" />
            <span>{dateRange(trainingClass.enrollmentStartTime, trainingClass.enrollmentEndTime)}</span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 text-outline" aria-hidden="true" />
            <span>{trainingClass.location || defaultLocation}</span>
          </p>
        </div>

        <div className="mt-6">
          <ProgressBar
            value={trainingClass.currentFormalCount}
            max={capacity}
            label="报名进度"
            tone={tone === "closed" ? "muted" : "primary"}
            compact
          />
          {trainingClass.currentWaitlistCount > 0 ? (
            <p className="mt-2 text-xs text-muted">
              候补 {trainingClass.currentWaitlistCount} 人
            </p>
          ) : null}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <Link
            className="rounded border border-vermilion px-3 py-2 text-center text-sm font-medium text-vermilion hover:bg-vermilion-soft/40"
            href={withSource(`/classes/${trainingClass.id}`, source)}
          >
            查看详情
          </Link>
          {registerable ? (
            <Link
              className="rounded bg-vermilion px-3 py-2 text-center text-sm font-medium text-white hover:bg-vermilion-dark"
              href={withSource(`/classes/${trainingClass.id}/register`, source)}
            >
              立即报名
            </Link>
          ) : (
            <span className="rounded bg-surface-container px-3 py-2 text-center text-sm text-muted">
              暂不可报
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

function dateRange(start?: string | Date | null, end?: string | Date | null) {
  const s = start ? new Date(start) : null;
  const e = end ? new Date(end) : null;
  if (!s && !e) return "报名时间以通知为准";
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
  });
  if (s && e) return `${formatter.format(s)} - ${formatter.format(e)}`;
  return formatter.format((s ?? e) as Date);
}
