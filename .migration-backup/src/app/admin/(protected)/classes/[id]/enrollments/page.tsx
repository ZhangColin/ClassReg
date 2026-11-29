import {
  ArrowLeft,
  BellRing,
  Download,
  Search,
  Trash2,
  UserCheck,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import type React from "react";
import {
  ENROLLMENT_STATUS_LABEL,
  NOTIFICATION_STATUS_LABEL,
  type EnrollmentStatus,
  type NotificationStatus,
} from "@/domain/constants";
import { prisma } from "@/lib/db";
import { listClassEnrollments } from "@/server/classes";
import { updateEnrollmentStatusAction } from "../../actions";

type ClassEnrollmentsPageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{
    keyword?: string;
    status?: string;
    notificationStatus?: string;
    createdFrom?: string;
    createdTo?: string;
    deleted?: string;
  }>;
};

const statusFilters = [
  { label: "所有状态", value: "" },
  { label: "正式报名", value: "FORMAL" },
  { label: "候补", value: "WAITLIST" },
  { label: "已取消", value: "CANCELED" },
] as const;

const notificationFilters = [
  { label: "全部通知状态", value: "" },
  { label: "未通知", value: "UNSENT" },
  { label: "已通知", value: "SENT" },
  { label: "发送失败", value: "FAILED" },
] as const;

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function maskMobile(mobile: string) {
  return mobile.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2");
}

function statusClass(status: string) {
  if (status === "FORMAL") return "bg-vermilion-soft text-primary";
  if (status === "WAITLIST") return "bg-surface-container text-muted";
  return "bg-slate-100 text-slate-500";
}

export default async function ClassEnrollmentsPage({
  params,
  searchParams,
}: ClassEnrollmentsPageProps) {
  const { id } = await params;
  const query = (await searchParams) ?? {};
  const keyword = query.keyword?.trim() ?? "";
  const status = query.status?.trim() ?? "";
  const notificationStatus = query.notificationStatus?.trim() ?? "";
  const createdFrom = query.createdFrom?.trim() ?? "";
  const createdTo = query.createdTo?.trim() ?? "";
  const { trainingClass, enrollments, summary } = await listClassEnrollments(
    prisma,
    id,
    { keyword, status, notificationStatus, createdFrom, createdTo },
  );

  return (
    <section>
      <div className="flex items-center gap-4">
        <Link
          href="/admin/classes"
          aria-label="返回班次管理"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant bg-surface text-ink hover:text-primary"
        >
          <ArrowLeft aria-hidden className="h-5 w-5" />
        </Link>
        <h1 className="text-2xl font-bold">{trainingClass.name} - 学员名单</h1>
      </div>

      {query.deleted ? (
        <div className="mt-6 rounded-lg border border-green-200 bg-green-50 px-5 py-4 text-sm text-green-700">
          错误报名记录已删除。
        </div>
      ) : null}

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        <MetricCard
          label="总报名数"
          value={summary.total}
          icon={<UsersRound aria-hidden className="h-6 w-6" />}
          tone="border-t-surface-container text-ink"
        />
        <MetricCard
          label="正式人数"
          value={summary.formal}
          icon={<UserCheck aria-hidden className="h-6 w-6" />}
          tone="border-t-vermilion text-primary"
        />
        <MetricCard
          label="候补人数"
          value={summary.waitlist}
          icon={<UsersRound aria-hidden className="h-6 w-6" />}
          tone="border-t-gold text-gold-dark"
        />
      </div>

      <div className="mt-8 overflow-x-auto rounded-lg border border-outline-variant bg-surface shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-4 p-6">
          <form className="flex flex-wrap gap-4" action={`/admin/classes/${id}/enrollments`}>
            <label className="relative">
              <span className="sr-only">搜索姓名或单位</span>
              <Search
                aria-hidden
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
              />
              <input
                name="keyword"
                defaultValue={keyword}
                placeholder="搜索姓名/单位/手机..."
                className="h-12 w-72 rounded-md border border-outline-variant bg-white px-12 text-sm outline-none focus:border-vermilion"
              />
            </label>
            <select
              name="status"
              aria-label="报名状态"
              defaultValue={status}
              className="h-12 w-44 rounded-md border border-outline-variant bg-white px-4 text-sm outline-none focus:border-vermilion"
            >
              {statusFilters.map((filter) => (
                <option key={filter.label} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>
            <select
              name="notificationStatus"
              aria-label="通知状态"
              defaultValue={notificationStatus}
              className="h-12 w-44 rounded-md border border-outline-variant bg-white px-4 text-sm outline-none focus:border-vermilion"
            >
              {notificationFilters.map((filter) => (
                <option key={filter.label} value={filter.value}>
                  {filter.label}
                </option>
              ))}
            </select>
            <input
              type="date"
              name="createdFrom"
              aria-label="报名开始日期"
              defaultValue={createdFrom}
              className="h-12 rounded-md border border-outline-variant bg-white px-4 text-sm outline-none focus:border-vermilion"
            />
            <input
              type="date"
              name="createdTo"
              aria-label="报名结束日期"
              defaultValue={createdTo}
              className="h-12 rounded-md border border-outline-variant bg-white px-4 text-sm outline-none focus:border-vermilion"
            />
            <button
              type="submit"
              className="h-12 rounded-md border border-outline-variant px-5 text-sm font-medium text-muted hover:text-primary"
            >
              筛选
            </button>
          </form>

          <div className="flex flex-wrap gap-3">
            <Link
              href={`/api/admin/classes/${id}/enrollments/export`}
              className="inline-flex h-12 items-center gap-2 rounded-md border border-vermilion px-5 text-sm font-semibold text-primary"
            >
              <Download aria-hidden className="h-4 w-4" />
              导出 Excel 名单
            </Link>
            <Link
              href={`/admin/classes/${id}/notification`}
              className="inline-flex h-12 items-center gap-2 rounded-md bg-vermilion px-5 text-sm font-semibold text-white"
            >
              <BellRing aria-hidden className="h-4 w-4" />
              开班通知
            </Link>
          </div>
        </div>

        <table className="w-full min-w-[1220px] text-left text-sm">
          <thead className="bg-surface-low text-muted">
            <tr>
              <th className="px-6 py-4 font-semibold">序号</th>
              <th className="px-6 py-4 font-semibold">姓名</th>
              <th className="px-6 py-4 font-semibold">性别</th>
              <th className="px-6 py-4 font-semibold">单位</th>
              <th className="px-6 py-4 font-semibold">职务</th>
              <th className="px-6 py-4 font-semibold">民族</th>
              <th className="px-6 py-4 font-semibold">手机</th>
              <th className="px-6 py-4 font-semibold">报名时间</th>
              <th className="px-6 py-4 font-semibold">报名状态</th>
              <th className="px-6 py-4 font-semibold">通知状态</th>
              <th className="px-6 py-4 text-right font-semibold">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {enrollments.map((enrollment, index) => (
              <tr key={enrollment.id}>
                <td className="px-6 py-5 text-muted">{index + 1}</td>
                <td className="px-6 py-5 font-medium text-ink">
                  {enrollment.name}
                </td>
                <td className="px-6 py-5 text-muted">{enrollment.gender}</td>
                <td className="px-6 py-5 text-muted">
                  {enrollment.organization}
                </td>
                <td className="px-6 py-5 text-muted">{enrollment.position}</td>
                <td className="px-6 py-5 text-muted">{enrollment.ethnicity}</td>
                <td className="px-6 py-5 text-muted">
                  {maskMobile(enrollment.mobile)}
                </td>
                <td className="px-6 py-5 text-muted">
                  {formatDate(enrollment.createdAt)}
                </td>
                <td className="px-6 py-5">
                  <span
                    className={`rounded-md px-3 py-1.5 text-xs font-medium ${statusClass(
                      enrollment.status,
                    )}`}
                  >
                    {ENROLLMENT_STATUS_LABEL[
                      enrollment.status as EnrollmentStatus
                    ] ?? enrollment.status}
                  </span>
                </td>
                <td className="px-6 py-5 text-muted">
                  {NOTIFICATION_STATUS_LABEL[
                    enrollment.notificationStatus as NotificationStatus
                  ] ?? enrollment.notificationStatus}
                </td>
                <td className="px-6 py-5">
                  <div className="flex justify-end gap-3">
                    <Link
                      href={`/admin/classes/${id}/enrollments/${enrollment.id}`}
                      className="rounded-md border border-outline-variant px-3 py-1.5 text-xs font-medium text-primary hover:bg-vermilion-soft"
                    >
                      详情
                    </Link>
                    {enrollment.status !== "FORMAL" ? (
                      <StatusButton
                        classId={id}
                        enrollmentId={enrollment.id}
                        status="FORMAL"
                        label="转正式"
                      />
                    ) : null}
                    {enrollment.status !== "WAITLIST" ? (
                      <StatusButton
                        classId={id}
                        enrollmentId={enrollment.id}
                        status="WAITLIST"
                        label="转候补"
                      />
                    ) : null}
                    {enrollment.status !== "CANCELED" ? (
                      <StatusButton
                        classId={id}
                        enrollmentId={enrollment.id}
                        status="CANCELED"
                        label={<Trash2 aria-label="取消报名" className="h-4 w-4" />}
                      />
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
            {enrollments.length === 0 ? (
              <tr>
                <td className="px-6 py-12 text-center text-muted" colSpan={11}>
                  暂无学员报名记录
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>

        <div className="flex items-center justify-between border-t border-outline-variant px-6 py-4 text-sm text-muted">
          <span>
            显示第 {enrollments.length > 0 ? 1 : 0} 至 {enrollments.length} 项，共{" "}
            {summary.total} 项
          </span>
          <span className="rounded-md bg-primary px-3 py-2 text-white">1</span>
        </div>
      </div>
    </section>
  );
}

function MetricCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone: string;
}) {
  return (
    <div
      className={`flex min-h-32 items-center justify-between rounded-lg border border-outline-variant border-t-4 bg-surface p-6 shadow-card ${tone}`}
    >
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-4 font-serif text-5xl font-bold">{value}</p>
      </div>
      <span className="flex h-16 w-16 items-center justify-center rounded-lg bg-surface-low">
        {icon}
      </span>
    </div>
  );
}

function StatusButton({
  classId,
  enrollmentId,
  status,
  label,
}: {
  classId: string;
  enrollmentId: string;
  status: string;
  label: React.ReactNode;
}) {
  return (
    <form action={updateEnrollmentStatusAction.bind(null, classId, enrollmentId)}>
      <input type="hidden" name="status" value={status} />
      <button
        type="submit"
        className="rounded-md border border-outline-variant px-3 py-1.5 text-xs font-medium text-primary hover:bg-vermilion-soft"
      >
        {label}
      </button>
    </form>
  );
}
