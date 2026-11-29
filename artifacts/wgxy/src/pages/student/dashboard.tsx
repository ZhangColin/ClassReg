import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { ArrowRight, BookOpenCheck, CalendarDays } from "lucide-react";
import { apiGet } from "@/lib/api";
import { formatDateTime } from "@/lib/china-time";

type StudentEnrollment = {
  id: string;
  classId: string;
  className: string;
  status: string;
  notificationStatus: string;
  createdAt: string;
  trainingClass: {
    id: string;
    category: string;
    theme: string;
    status: string;
  } | null;
};

const STATUS_LABELS: Record<string, string> = {
  FORMAL: "正式报名",
  WAITLIST: "候补",
};

const NOTIFICATION_LABELS: Record<string, string> = {
  UNSENT: "未通知",
  SENT: "已通知",
};

function statusTone(status: string) {
  if (status === "FORMAL") return "bg-vermilion-soft text-primary";
  return "bg-surface-container text-muted";
}

export default function StudentDashboardPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ["student-enrollments"],
    queryFn: () =>
      apiGet<{ enrollments: StudentEnrollment[] }>("/student/enrollments"),
    retry: false,
  });

  const enrollments = data?.enrollments ?? [];

  return (
    <div>
      <div className="flex items-center gap-2 text-primary">
        <BookOpenCheck aria-hidden className="h-6 w-6" />
        <h1 className="font-serif text-2xl font-bold">我的报名</h1>
      </div>
      <p className="mt-2 text-sm text-muted">
        以下是您报名的全部培训班次，点击可查看培训基础信息。
      </p>

      {isLoading ? (
        <div className="mt-10 text-center text-muted">加载中…</div>
      ) : isError ? (
        <div className="mt-10 text-center text-primary">加载失败，请稍后重试。</div>
      ) : enrollments.length === 0 ? (
        <div className="mt-10 rounded-lg border border-dashed border-outline-variant bg-surface px-6 py-12 text-center text-muted">
          <p>您还没有报名任何培训。</p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            去浏览培训班次
            <ArrowRight aria-hidden className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {enrollments.map((enrollment) => (
            <li
              key={enrollment.id}
              className="rounded-lg border border-outline-variant bg-surface p-5 shadow-card"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {enrollment.trainingClass?.category ? (
                      <span className="rounded-full bg-surface-container px-2.5 py-0.5 text-xs font-medium text-muted">
                        {enrollment.trainingClass.category}
                      </span>
                    ) : null}
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone(enrollment.status)}`}
                    >
                      {STATUS_LABELS[enrollment.status] ?? enrollment.status}
                    </span>
                    <span className="rounded-full bg-surface-container px-2.5 py-0.5 text-xs font-medium text-muted">
                      {NOTIFICATION_LABELS[enrollment.notificationStatus] ??
                        enrollment.notificationStatus}
                    </span>
                  </div>
                  <h2 className="mt-3 font-serif text-lg font-bold text-ink">
                    {enrollment.className}
                  </h2>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
                    <CalendarDays aria-hidden className="h-4 w-4" />
                    报名时间：{formatDateTime(enrollment.createdAt)}
                  </p>
                </div>
                <Link
                  href={`/classes/${enrollment.classId}?from=student`}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-vermilion px-4 py-2 text-sm font-semibold text-white shadow-card transition hover:bg-vermilion-dark"
                >
                  查看培训信息
                  <ArrowRight aria-hidden className="h-4 w-4" />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
