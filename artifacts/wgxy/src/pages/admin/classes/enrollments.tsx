import {
  ArrowLeft,
  BellRing,
  Download,
  Search,
  Trash2,
  UserCheck,
  UsersRound,
} from "lucide-react";
import type React from "react";
import { Link, useParams, useSearch, useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ENROLLMENT_STATUS_LABEL,
  NOTIFICATION_STATUS_LABEL,
  type EnrollmentStatus,
  type NotificationStatus,
} from "@/domain/constants";
import { apiGet, apiPost } from "@/lib/api";
import { formatDateTime } from "@/lib/china-time";

type Enrollment = Record<string, any>;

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

function maskMobile(mobile: string) {
  return mobile.replace(/^(\d{3})\d{4}(\d{4})$/, "$1****$2");
}

function statusClass(status: string) {
  if (status === "FORMAL") return "bg-vermilion-soft text-primary";
  if (status === "WAITLIST") return "bg-surface-container text-muted";
  return "bg-slate-100 text-slate-500";
}

export default function ClassEnrollmentsPage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearch();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const params = new URLSearchParams(search);
  const keyword = params.get("keyword")?.trim() ?? "";
  const status = params.get("status")?.trim() ?? "";
  const notificationStatus = params.get("notificationStatus")?.trim() ?? "";
  const createdFrom = params.get("createdFrom")?.trim() ?? "";
  const createdTo = params.get("createdTo")?.trim() ?? "";
  const deleted = params.get("deleted");

  const queryKey = [
    "class-enrollments",
    id,
    keyword,
    status,
    notificationStatus,
    createdFrom,
    createdTo,
  ];

  const { data } = useQuery({
    queryKey,
    queryFn: () => {
      const qs = new URLSearchParams();
      if (keyword) qs.set("keyword", keyword);
      if (status) qs.set("status", status);
      if (notificationStatus) qs.set("notificationStatus", notificationStatus);
      if (createdFrom) qs.set("createdFrom", createdFrom);
      if (createdTo) qs.set("createdTo", createdTo);
      const suffix = qs.toString();
      return apiGet<{
        trainingClass: Record<string, any>;
        enrollments: Enrollment[];
        summary: { total: number; formal: number; waitlist: number };
      }>(`/admin/classes/${id}/enrollments${suffix ? `?${suffix}` : ""}`);
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      enrollmentId,
      nextStatus,
    }: {
      enrollmentId: string;
      nextStatus: string;
    }) =>
      apiPost(`/admin/classes/${id}/enrollments/${enrollmentId}/status`, {
        status: nextStatus,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
  });

  function onFilter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const qs = new URLSearchParams();
    for (const key of [
      "keyword",
      "status",
      "notificationStatus",
      "createdFrom",
      "createdTo",
    ]) {
      const value = formData.get(key);
      if (typeof value === "string" && value.trim()) qs.set(key, value.trim());
    }
    const suffix = qs.toString();
    setLocation(
      `/admin/classes/${id}/enrollments${suffix ? `?${suffix}` : ""}`,
    );
  }

  if (!data) {
    return <p className="text-sm text-muted">加载中…</p>;
  }

  const { trainingClass, enrollments, summary } = data;

  return (
    <section>
      <div className="flex items-center gap-3">
        <Link
          href="/admin/classes"
          aria-label="返回班次管理"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface text-ink hover:text-primary"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
        </Link>
        <p className="truncate text-base font-semibold text-ink">{trainingClass.name} · 学员名单</p>
      </div>

      {deleted ? (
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
          <form className="flex flex-wrap gap-4" onSubmit={onFilter}>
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
            <a
              href={`/api/admin/classes/${id}/enrollments/export`}
              className="inline-flex h-12 items-center gap-2 rounded-md border border-vermilion px-5 text-sm font-semibold text-primary"
            >
              <Download aria-hidden className="h-4 w-4" />
              导出 Excel 名单
            </a>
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
                <td className="px-6 py-5 text-muted">{enrollment.organization}</td>
                <td className="px-6 py-5 text-muted">{enrollment.position}</td>
                <td className="px-6 py-5 text-muted">{enrollment.ethnicity}</td>
                <td className="px-6 py-5 text-muted">
                  {maskMobile(enrollment.mobile)}
                </td>
                <td className="px-6 py-5 text-muted">
                  {formatDateTime(enrollment.createdAt)}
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
                        onClick={() =>
                          statusMutation.mutate({
                            enrollmentId: enrollment.id,
                            nextStatus: "FORMAL",
                          })
                        }
                        label="转正式"
                      />
                    ) : null}
                    {enrollment.status !== "WAITLIST" ? (
                      <StatusButton
                        onClick={() =>
                          statusMutation.mutate({
                            enrollmentId: enrollment.id,
                            nextStatus: "WAITLIST",
                          })
                        }
                        label="转候补"
                      />
                    ) : null}
                    {enrollment.status !== "CANCELED" ? (
                      <StatusButton
                        onClick={() =>
                          statusMutation.mutate({
                            enrollmentId: enrollment.id,
                            nextStatus: "CANCELED",
                          })
                        }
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
  onClick,
  label,
}: {
  onClick: () => void;
  label: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-md border border-outline-variant px-3 py-1.5 text-xs font-medium text-primary hover:bg-vermilion-soft"
    >
      {label}
    </button>
  );
}
