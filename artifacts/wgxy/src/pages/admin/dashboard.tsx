import { useQuery } from "@tanstack/react-query";
import {
  BellRing,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  QrCode,
  TrendingUp,
  UsersRound,
} from "lucide-react";
import { Link } from "wouter";
import type React from "react";
import { CLASS_STATUS_LABEL, type ClassStatus } from "@/domain/constants";
import { apiGet } from "@/lib/api";

type Dashboard = {
  metrics: {
    publishedClassCount: number;
    totalEnrollmentCount: number;
    todayNewEnrollmentCount: number;
    readyClassCount: number;
    recruitingClassCount: number;
    waitlistEnrollmentCount: number;
    notificationSuccessRate: number;
  };
  classProgress: Array<{
    id: string;
    name: string;
    status: string;
    progressPercent: number;
    formalCount: number;
    maxFormalCount: number;
    waitlistCount: number;
    latestEnrollmentName: string | null;
    latestEnrollmentAt: string | null;
    visitCount: number;
    conversionRate: number;
  }>;
  sourceVisits: Array<{ source: string; count: number }>;
  organizationRanking: Array<{ organization: string; count: number }>;
};

function formatDate(date?: string | null) {
  if (!date) return "暂无";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

function statusLabel(status: string) {
  return CLASS_STATUS_LABEL[status as ClassStatus] ?? status;
}

export default function AdminDashboardPage() {
  const { data } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () => apiGet<Dashboard>("/admin/dashboard"),
  });

  if (!data) {
    return <p className="text-sm text-muted">加载中…</p>;
  }

  const dashboard = data;
  const { metrics } = dashboard;

  return (
    <section>
      <div className="flex flex-wrap items-center justify-end gap-3">
        <Link
          href="/admin/qrcodes"
          className="inline-flex h-10 items-center gap-2 rounded-md border border-outline-variant bg-white px-4 text-sm font-semibold text-primary hover:bg-surface-low"
        >
          <QrCode aria-hidden className="h-4 w-4" />
          二维码管理
        </Link>
      </div>

      <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <MetricCard
          label="已发布班次"
          value={metrics.publishedClassCount}
          hint="招生中、已成班、已通知"
          icon={<ClipboardList aria-hidden className="h-6 w-6" />}
        />
        <MetricCard
          label="总报名数"
          value={metrics.totalEnrollmentCount}
          hint={`今日新增 ${metrics.todayNewEnrollmentCount}`}
          icon={<UsersRound aria-hidden className="h-6 w-6" />}
        />
        <MetricCard
          label="达到成班"
          value={metrics.readyClassCount}
          hint={`招生中 ${metrics.recruitingClassCount}`}
          icon={<CheckCircle2 aria-hidden className="h-6 w-6" />}
        />
        <MetricCard
          label="候补人数"
          value={metrics.waitlistEnrollmentCount}
          hint="进入候补名单的报名"
          icon={<UsersRound aria-hidden className="h-6 w-6" />}
        />
        <MetricCard
          label="今日新增"
          value={metrics.todayNewEnrollmentCount}
          hint="按中国时区统计"
          icon={<TrendingUp aria-hidden className="h-6 w-6" />}
        />
        <MetricCard
          label="通知成功率"
          value={`${metrics.notificationSuccessRate}%`}
          hint="短信发送记录口径"
          icon={<BellRing aria-hidden className="h-6 w-6" />}
        />
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface shadow-card">
          <div className="flex items-center justify-between gap-4 p-6">
            <div>
              <h2 className="text-lg font-bold">班次进度</h2>
              <p className="mt-1 text-sm text-muted">
                按正式报名人数计算进度，同时显示最近报名和转化情况。
              </p>
            </div>
            <Link href="/admin/classes" className="text-sm font-semibold text-primary">
              管理班次
            </Link>
          </div>

          <table className="w-full min-w-[1040px] text-left text-sm">
            <thead className="bg-surface-low text-muted">
              <tr>
                <th className="px-6 py-4 font-semibold">班次</th>
                <th className="px-6 py-4 font-semibold">状态</th>
                <th className="px-6 py-4 font-semibold">正式/名额</th>
                <th className="px-6 py-4 font-semibold">候补</th>
                <th className="px-6 py-4 font-semibold">最近报名</th>
                <th className="px-6 py-4 font-semibold">访问/转化</th>
                <th className="px-6 py-4 text-right font-semibold">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {dashboard.classProgress.map((item) => (
                <tr key={item.id}>
                  <td className="px-6 py-5">
                    <p className="font-medium text-ink">{item.name}</p>
                    <div className="mt-3 h-2 w-56 rounded-full bg-surface-container">
                      <div
                        className="h-2 rounded-full bg-vermilion"
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-6 py-5 text-muted">{statusLabel(item.status)}</td>
                  <td className="px-6 py-5 text-muted">
                    {item.formalCount}/{item.maxFormalCount}
                  </td>
                  <td className="px-6 py-5 text-muted">{item.waitlistCount}</td>
                  <td className="px-6 py-5 text-muted">
                    <span className="block">{item.latestEnrollmentName ?? "暂无"}</span>
                    <span className="text-xs">{formatDate(item.latestEnrollmentAt)}</span>
                  </td>
                  <td className="px-6 py-5 text-muted">
                    {item.visitCount}/{item.conversionRate}%
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex justify-end gap-3">
                      <Link
                        href={`/admin/classes/${item.id}/enrollments`}
                        className="font-medium text-primary"
                      >
                        名单
                      </Link>
                      <Link
                        href={`/admin/classes/${item.id}/notification`}
                        className="font-medium text-primary"
                      >
                        通知
                      </Link>
                      <a
                        href={`/api/admin/classes/${item.id}/enrollments/export`}
                        className="font-medium text-primary"
                      >
                        导出
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <aside className="space-y-6">
          <RankingCard
            title="访问来源"
            emptyText="暂无访问数据"
            rows={dashboard.sourceVisits.map((item) => ({
              label: item.source,
              value: item.count,
            }))}
          />
          <RankingCard
            title="报名单位排行"
            emptyText="暂无报名数据"
            rows={dashboard.organizationRanking.map((item) => ({
              label: item.organization,
              value: item.count,
            }))}
          />
          <Link
            href="/"
            className="flex items-center justify-between rounded-lg border border-outline-variant bg-surface p-5 text-sm font-semibold text-primary shadow-card"
          >
            打开前台报名入口
            <ExternalLink aria-hidden className="h-4 w-4" />
          </Link>
        </aside>
      </div>
    </section>
  );
}

function MetricCard({
  label,
  value,
  hint,
  icon,
}: {
  label: string;
  value: number | string;
  hint: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex min-h-32 items-center justify-between rounded-lg border border-outline-variant bg-surface p-6 shadow-card">
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-3 font-serif text-4xl font-bold text-ink">{value}</p>
        <p className="mt-3 text-xs text-muted">{hint}</p>
      </div>
      <span className="flex h-14 w-14 items-center justify-center rounded-lg bg-vermilion-soft text-primary">
        {icon}
      </span>
    </div>
  );
}

function RankingCard({
  title,
  rows,
  emptyText,
}: {
  title: string;
  rows: { label: string; value: number }[];
  emptyText: string;
}) {
  return (
    <div className="rounded-lg border border-outline-variant bg-surface p-6 shadow-card">
      <h2 className="text-lg font-bold">{title}</h2>
      <div className="mt-5 space-y-3">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-4 rounded-md bg-surface-low px-4 py-3 text-sm"
          >
            <span className="min-w-0 truncate text-ink">{row.label}</span>
            <span className="font-semibold text-primary">{row.value}</span>
          </div>
        ))}
        {rows.length === 0 ? (
          <p className="rounded-md bg-surface-low px-4 py-6 text-center text-sm text-muted">
            {emptyText}
          </p>
        ) : null}
      </div>
    </div>
  );
}
