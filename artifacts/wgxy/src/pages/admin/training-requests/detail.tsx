import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { useState } from "react";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { apiGet, apiPatch, apiDel } from "@/lib/api";
import { formatDate } from "@/lib/china-time";

type TrainingRequest = {
  id: string;
  topic: string;
  description: string;
  expectedStartDate: string | null;
  expectedDays: number | null;
  headCount: number;
  contactName: string;
  contactOrganization: string;
  contactPosition: string | null;
  contactMobile: string;
  contactEmail: string | null;
  status: string;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
};

const STATUS_OPTIONS = [
  { value: "PENDING", label: "待处理" },
  { value: "PROCESSING", label: "处理中" },
  { value: "ARRANGED", label: "已安排" },
  { value: "CLOSED", label: "已关闭" },
];

function statusBadge(status: string) {
  if (status === "PENDING") return "bg-amber-50 text-amber-700 border-amber-200";
  if (status === "PROCESSING") return "bg-blue-50 text-blue-700 border-blue-200";
  if (status === "ARRANGED") return "bg-green-50 text-green-700 border-green-200";
  return "bg-slate-50 text-slate-500 border-slate-200";
}

function InfoRow({ label, value }: { label: string; value?: string | number | null }) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex gap-4 text-sm">
      <span className="w-28 shrink-0 text-muted">{label}</span>
      <span className="text-ink">{value}</span>
    </div>
  );
}

export default function AdminTrainingRequestDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin-training-request", id],
    queryFn: () => apiGet<{ request: TrainingRequest }>(`/admin/training-requests/${id}`),
    enabled: !!id,
  });

  const req = data?.request;

  const [editStatus, setEditStatus] = useState<string | null>(null);
  const [notes, setNotes] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  const effectiveStatus = editStatus ?? req?.status ?? "PENDING";
  const effectiveNotes = notes ?? req?.adminNotes ?? "";

  async function handleSave() {
    setSaving(true);
    setSaveMsg("");
    try {
      await apiPatch(`/admin/training-requests/${id}`, {
        status: effectiveStatus,
        adminNotes: effectiveNotes,
      });
      qc.invalidateQueries({ queryKey: ["admin-training-requests"] });
      qc.invalidateQueries({ queryKey: ["admin-training-request", id] });
      setSaveMsg("保存成功");
    } catch {
      setSaveMsg("保存失败");
    } finally {
      setSaving(false);
    }
  }

  const deleteMut = useMutation({
    mutationFn: () => apiDel(`/admin/training-requests/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-training-requests"] });
      setLocation("/admin/training-requests");
    },
  });

  if (isLoading) {
    return <p className="py-10 text-center text-sm text-muted">加载中…</p>;
  }
  if (!req) {
    return <p className="py-10 text-center text-sm text-muted">申请记录不存在</p>;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/training-requests"
          className="flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-surface-low hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <h1 className="text-xl font-bold text-ink">培训申请详情</h1>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {/* Main info */}
        <div className="space-y-5 lg:col-span-2">
          <div className="rounded-xl border border-outline-variant bg-surface p-6">
            <h2 className="mb-4 text-sm font-semibold text-muted">培训需求</h2>
            <p className="text-base font-semibold text-ink">{req.topic}</p>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-ink">{req.description}</p>
            <div className="mt-4 space-y-2">
              <InfoRow label="期望培训时间" value={req.expectedStartDate} />
              <InfoRow label="期望培训天数" value={req.expectedDays != null ? `${req.expectedDays} 天` : null} />
              <InfoRow label="预计参训人数" value={`${req.headCount} 人`} />
            </div>
          </div>

          <div className="rounded-xl border border-outline-variant bg-surface p-6">
            <h2 className="mb-4 text-sm font-semibold text-muted">联系人信息</h2>
            <div className="space-y-2">
              <InfoRow label="联系人" value={req.contactName} />
              <InfoRow label="职务" value={req.contactPosition} />
              <InfoRow label="单位" value={req.contactOrganization} />
              <InfoRow label="手机" value={req.contactMobile} />
              <InfoRow label="邮箱" value={req.contactEmail} />
            </div>
          </div>
        </div>

        {/* Status panel */}
        <div className="space-y-5">
          <div className="rounded-xl border border-outline-variant bg-surface p-5">
            <h2 className="mb-4 text-sm font-semibold text-muted">处理状态</h2>

            <div className="mb-3">
              <span className={`inline-block rounded border px-2 py-0.5 text-xs font-medium ${statusBadge(req.status)}`}>
                {STATUS_OPTIONS.find((s) => s.value === req.status)?.label ?? req.status}
              </span>
            </div>

            <label className="block text-xs font-medium text-muted">更改状态</label>
            <select
              value={effectiveStatus}
              onChange={(e) => setEditStatus(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-outline-variant bg-surface-low px-3 py-2 text-sm text-ink focus:border-vermilion focus:outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>

            <label className="mt-4 block text-xs font-medium text-muted">处理备注</label>
            <textarea
              rows={4}
              value={effectiveNotes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="记录联系情况、安排信息等…"
              className="mt-1.5 w-full rounded-lg border border-outline-variant bg-surface-low px-3 py-2 text-sm text-ink focus:border-vermilion focus:outline-none"
            />

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="mt-3 w-full rounded-lg bg-vermilion py-2 text-sm font-semibold text-white hover:bg-vermilion-dark disabled:opacity-60"
            >
              {saving ? "保存中…" : "保存"}
            </button>
            {saveMsg ? (
              <p className={`mt-2 text-center text-xs ${saveMsg === "保存成功" ? "text-green-600" : "text-vermilion"}`}>
                {saveMsg}
              </p>
            ) : null}

            <div className="mt-4 border-t border-outline-variant pt-4 text-xs text-muted space-y-1">
              <p>提交时间：{formatDate(req.createdAt)}</p>
              <p>最后更新：{formatDate(req.updatedAt)}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (confirm("确定删除此申请记录吗？此操作不可恢复。")) deleteMut.mutate();
            }}
            disabled={deleteMut.isPending}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 py-2.5 text-sm font-medium text-red-600 hover:bg-red-100 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" />
            删除申请
          </button>
        </div>
      </div>
    </div>
  );
}
