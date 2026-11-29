import { CalendarDays, Plus, Search } from "lucide-react";
import { Link, useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { CLASS_STATUS_LABEL, type ClassStatus } from "@/domain/constants";
import { apiGet } from "@/lib/api";
import { formatDate } from "@/lib/china-time";

type AdminClass = Record<string, any>;

const statusFilters = [
  { label: "全部班次", value: "" },
  { label: "进行中", value: "PUBLISHED" },
  { label: "已成班", value: "READY_TO_OPEN" },
] as const;

function formatClassTime(start?: string | null, end?: string | null) {
  if (!start && !end) return "计划时间待定";
  if (start && end) return `${formatDate(start)} 至 ${formatDate(end)}`;
  return formatDate(start ?? end);
}

function classStatusTone(status: string) {
  if (status === "READY_TO_OPEN" || status === "NOTIFIED") {
    return "bg-vermilion-soft text-primary";
  }
  if (status === "CLOSED" || status === "ENDED") {
    return "bg-surface-container text-muted";
  }
  return "bg-gold/70 text-gold-dark";
}

function buildHref(keyword: string, status: string) {
  const params = new URLSearchParams();
  if (keyword) params.set("keyword", keyword);
  if (status) params.set("status", status);
  const query = params.toString();
  return query ? `/admin/classes?${query}` : "/admin/classes";
}

export default function AdminClassesPage() {
  const search = useSearch();
  const [, setLocation] = useLocation();
  const params = new URLSearchParams(search);
  const keyword = params.get("keyword")?.trim() ?? "";
  const status = params.get("status")?.trim() ?? "";

  const { data } = useQuery({
    queryKey: ["admin-classes", keyword, status],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (keyword) qs.set("keyword", keyword);
      if (status) qs.set("status", status);
      const suffix = qs.toString();
      return apiGet<{ classes: AdminClass[] }>(
        `/admin/classes${suffix ? `?${suffix}` : ""}`,
      );
    },
  });

  const classes = data?.classes ?? [];

  function onSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("keyword");
    setLocation(buildHref(typeof value === "string" ? value.trim() : "", status));
  }

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <form className="relative" onSubmit={onSearch}>
            <Search
              aria-hidden
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted"
            />
            <input
              name="keyword"
              defaultValue={keyword}
              placeholder="搜索班次名称、类型..."
              aria-label="搜索班次"
              className="h-12 w-80 rounded-md border border-outline-variant bg-surface px-12 text-sm shadow-card outline-none focus:border-vermilion"
            />
          </form>
          <Link
            href="/admin/classes/new"
            className="inline-flex h-12 items-center gap-2 rounded-md bg-vermilion px-5 text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark"
          >
            <Plus aria-hidden className="h-5 w-5" />
            新建班次
          </Link>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-3">
          {statusFilters.map((filter) => {
            const active = status === filter.value;
            return (
              <Link
                key={filter.label}
                href={buildHref(keyword, filter.value)}
                className={
                  active
                    ? "rounded-full border border-vermilion px-5 py-2 text-sm font-medium text-primary"
                    : "rounded-full border border-outline-variant bg-surface px-5 py-2 text-sm font-medium text-muted hover:text-primary"
                }
              >
                {filter.label}
              </Link>
            );
          })}
        </div>
        <p className="text-sm text-muted">按创建时间倒序</p>
      </div>

      <div className="mt-7 overflow-x-auto rounded-lg border border-outline-variant bg-surface shadow-card">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="border-t-4 border-gold bg-surface-low text-muted">
            <tr>
              <th className="px-6 py-4 font-semibold">培训名称</th>
              <th className="px-6 py-4 font-semibold">类型</th>
              <th className="px-6 py-4 font-semibold">计划时间</th>
              <th className="px-6 py-4 font-semibold">状态</th>
              <th className="px-6 py-4 font-semibold">报名人数 / 上限</th>
              <th className="px-6 py-4 text-right font-semibold">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {classes.map((trainingClass) => {
              const progress =
                trainingClass.maxFormalCount > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (trainingClass.currentFormalCount /
                          trainingClass.maxFormalCount) *
                          100,
                      ),
                    )
                  : 0;
              const label =
                CLASS_STATUS_LABEL[trainingClass.status as ClassStatus] ??
                trainingClass.status;

              return (
                <tr key={trainingClass.id} className="align-middle">
                  <td className="px-6 py-5">
                    <p className="max-w-60 text-base font-bold leading-7 text-ink">
                      {trainingClass.name}
                    </p>
                    <p className="mt-1 text-sm text-muted">{trainingClass.theme}</p>
                    <p className="mt-1 text-xs text-muted">
                      班级编号：{trainingClass.id.slice(0, 12)}
                    </p>
                  </td>
                  <td className="px-6 py-5 text-muted">{trainingClass.category}</td>
                  <td className="px-6 py-5 text-ink">
                    <span className="inline-flex items-center gap-2">
                      <CalendarDays aria-hidden className="h-4 w-4 text-muted" />
                      {formatClassTime(
                        trainingClass.plannedStartTime,
                        trainingClass.enrollmentEndTime,
                      )}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <span
                      className={`inline-flex min-w-14 justify-center rounded-full px-3 py-2 text-xs font-medium ${classStatusTone(
                        trainingClass.status,
                      )}`}
                    >
                      {label}
                    </span>
                  </td>
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-4">
                      <span>
                        <strong className="text-primary">
                          {trainingClass.currentFormalCount}
                        </strong>
                        /{trainingClass.maxFormalCount}
                      </span>
                      <span className="text-muted">{progress}%</span>
                    </div>
                    <div className="mt-2 h-1.5 w-36 overflow-hidden rounded-full bg-surface-container">
                      <div
                        className="h-full rounded-full bg-vermilion"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    {trainingClass.currentWaitlistCount > 0 ? (
                      <p className="mt-2 text-xs text-muted">
                        候补 {trainingClass.currentWaitlistCount}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-6 py-5 text-right">
                    <div className="flex justify-end gap-5 text-sm font-medium text-primary">
                      <Link href={`/admin/classes/${trainingClass.id}/edit`}>
                        编辑
                      </Link>
                      <Link href={`/admin/classes/${trainingClass.id}/enrollments`}>
                        查看名单
                      </Link>
                      <Link href={`/admin/classes/${trainingClass.id}/notification`}>
                        开班通知
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-outline-variant px-6 py-4 text-sm text-muted">
          <span>共 {classes.length} 条记录</span>
          <span className="rounded-md bg-primary px-3 py-2 text-white">1</span>
        </div>
      </div>
    </section>
  );
}
