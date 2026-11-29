import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import { ChevronRight, Search } from "lucide-react";
import { apiGet } from "@/lib/api";
import { formatDate } from "@/lib/china-time";

type TrainingRequest = {
  id: string;
  topic: string;
  headCount: number;
  contactName: string;
  contactOrganization: string;
  contactMobile: string;
  status: string;
  createdAt: string;
};

const STATUS_OPTIONS = [
  { value: "", label: "全部" },
  { value: "PENDING", label: "待处理" },
  { value: "PROCESSING", label: "处理中" },
  { value: "ARRANGED", label: "已安排" },
  { value: "CLOSED", label: "已关闭" },
];

function statusBadge(status: string) {
  if (status === "PENDING") return { label: "待处理", cls: "bg-amber-50 text-amber-700 border-amber-200" };
  if (status === "PROCESSING") return { label: "处理中", cls: "bg-blue-50 text-blue-700 border-blue-200" };
  if (status === "ARRANGED") return { label: "已安排", cls: "bg-green-50 text-green-700 border-green-200" };
  if (status === "CLOSED") return { label: "已关闭", cls: "bg-slate-50 text-slateate-500 border-slate-200" };
  return { label: status, cls: "bg-slate-50 text-slate-500 border-slate-200" };
}

export default function AdminTrainingRequestsPage() {
  const [status, setStatus] = useState("");
  const [keyword, setKeyword] = useState("");
  const [q, setQ] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-training-requests", status, q],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (status) qs.set("status", status);
      if (q) qs.set("q", q);
      return apiGet<{ requests: TrainingRequest[] }>(
        `/admin/training-requests${qs.toString() ? `?${qs}` : ""}`,
      );
    },
  });

  const requests = data?.requests ?? [];

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold text-ink">培训申请</h1>
          <p className="mt-1 text-sm text-muted">公众提交的定制培训需求，请及时跟进处理。</p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") setQ(keyword); }}
            placeholder="搜索主题、单位或联系人…"
            className="h-10 w-full rounded-lg border border-outline-variant bg-white pl-9 pr-4 text-sm text-ink focus:border-vermilion focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setQ(keyword)}
          className="h-10 rounded-lg bg-vermilion px-4 text-sm font-medium text-white hover:bg-vermilion-dark"
        >
          搜索
        </button>
      </div>

      <div className="mt-3 flex gap-2 overflow-x-auto">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setStatus(opt.value)}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
              status === opt.value
                ? "border-vermilion bg-vermilion text-white"
                : "border-outline-variant bg-white text-muted"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="mt-6 overflow-hidden rounded-xl border border-outline-variant bg-surface">
        {isLoading ? (
          <p className="py-12 text-center text-sm text-muted">加载中…</p>
        ) : requests.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted">暂无培训申请记录</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-outline-variant bg-surface-low text-left text-xs font-medium text-muted">
                <th className="px-4 py-3">培训主题</th>
                <th className="hidden px-4 py-3 sm:table-cell">单位</th>
                <th className="hidden px-4 py-3 md:table-cell">联系人</th>
                <th className="hidden px-4 py-3 md:table-cell">人数</th>
                <th className="hidden px-4 py-3 lg:table-cell">提交时间</th>
                <th className="px-4 py-3">状态</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {requests.map((r) => {
                const badge = statusBadge(r.status);
                return (
                  <tr key={r.id} className="hover:bg-surface-low">
                    <td className="max-w-[180px] truncate px-4 py-4 font-medium text-ink">
                      {r.topic}
                    </td>
                    <td className="hidden max-w-[160px] truncate px-4 py-4 text-muted sm:table-cell">
                      {r.contactOrganization}
                    </td>
                    <td className="hidden px-4 py-4 text-muted md:table-cell">
                      {r.contactName}
                    </td>
                    <td className="hidden px-4 py-4 text-muted md:table-cell">
                      {r.headCount} 人
                    </td>
                    <td className="hidden px-4 py-4 text-muted lg:table-cell">
                      {formatDate(r.createdAt)}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <Link
                        href={`/admin/training-requests/${r.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        查看 <ChevronRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
