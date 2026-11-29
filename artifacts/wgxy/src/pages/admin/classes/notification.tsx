import { ArrowLeft, BellRing, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { NotificationPreview } from "@/components/admin/notification-preview";
import { formatChinaDateTimeInput } from "@/lib/china-time";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import { useSettings } from "@/components/public/page-shell";

type Enrollment = Record<string, any>;

const formId = "class-notification-form";

export default function ClassNotificationPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(
    null,
  );
  const { data: settingsData } = useSettings();
  const defaultLocation = settingsData?.settings?.contactAddress || "国家文化和旅游干部学院";

  const queryKey = ["class-notification", id];
  const { data } = useQuery({
    queryKey,
    queryFn: () =>
      apiGet<{ trainingClass: Record<string, any>; enrollments: Enrollment[] }>(
        `/admin/classes/${id}/notification`,
      ),
  });

  const mutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiPost<{ saved?: boolean; sent?: number; failed?: number }>(
        `/admin/classes/${id}/notify`,
        payload,
      ),
    onSuccess: (result) => {
      if (result.saved) {
        setNotice({ tone: "success", text: "开班信息已保存。" });
      } else {
        setNotice({
          tone: "success",
          text: `已发送 ${result.sent ?? 0} 条通知，失败 ${result.failed ?? 0} 条。`,
        });
      }
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => {
      setNotice({
        tone: "error",
        text: err instanceof ApiError ? err.message : "操作失败",
      });
    },
  });

  if (!data) {
    return <p className="text-sm text-muted">加载中…</p>;
  }

  const { trainingClass, enrollments } = data;
  const formalCount = enrollments.filter((item) => item.status === "FORMAL").length;
  const canNotify = ["READY_TO_OPEN", "NOTIFIED"].includes(trainingClass.status);
  const previewDefaults = {
    startTime: formatChinaDateTimeInput(trainingClass.plannedStartTime),
    checkinTime: formatChinaDateTimeInput(trainingClass.checkinTime),
    location: trainingClass.location || defaultLocation,
    contactName: trainingClass.contactName,
    contactPhone: trainingClass.contactPhone,
    note: trainingClass.checkinNotice ?? "请携带身份证，按学院要求报到。",
  };
  const previewDetailUrl = `${window.location.origin}/notice/${
    enrollments[0]?.noticeToken ?? "example"
  }`;

  function submit(intent: "save" | "send", form: HTMLFormElement) {
    const formData = new FormData(form);
    const selectedEnrollmentIds = formData
      .getAll("selectedEnrollmentIds")
      .map((v) => String(v));
    const payload: Record<string, unknown> = {
      intent,
      startTime: String(formData.get("startTime") ?? "").trim(),
      checkinTime: String(formData.get("checkinTime") ?? "").trim(),
      location: String(formData.get("location") ?? "").trim(),
      contactName: String(formData.get("contactName") ?? "").trim(),
      contactPhone: String(formData.get("contactPhone") ?? "").trim(),
      note: String(formData.get("note") ?? "").trim(),
      confirmed: formData.get("confirmed") === "yes" ? "yes" : "",
      includeWaitlist: formData.get("includeWaitlist") === "on" ? "on" : "",
      selectedEnrollmentIds,
    };
    mutation.mutate(payload);
  }

  return (
    <section>
      <div className="flex items-center gap-3">
        <Link
          href={`/admin/classes/${id}/enrollments`}
          aria-label="返回名单"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface text-ink hover:text-primary"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-ink">{trainingClass.name} · 开班通知</p>
          <p className="mt-0.5 text-xs text-muted">正式报名 {formalCount} 人 · 当前状态 {trainingClass.status}</p>
        </div>
      </div>

      {notice ? (
        <div
          className={`mt-6 flex items-center gap-3 rounded-lg border px-5 py-4 text-sm ${
            notice.tone === "success"
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-red-200 bg-red-50 text-vermilion"
          }`}
        >
          {notice.tone === "success" ? (
            <CheckCircle2 aria-hidden className="h-5 w-5" />
          ) : null}
          {notice.text}
        </div>
      ) : null}

      <form
        id={formId}
        onSubmit={(event) => event.preventDefault()}
        className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]"
      >
        <div className="rounded-lg border border-outline-variant bg-surface p-6 shadow-card">
          <div className="flex items-center gap-3 text-primary">
            <BellRing aria-hidden className="h-5 w-5" />
            <h2 className="text-lg font-bold">通知内容</h2>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <TextField
              label="开班时间"
              name="startTime"
              defaultValue={previewDefaults.startTime}
              placeholder="2026-07-01 09:00"
            />
            <TextField
              label="报到时间"
              name="checkinTime"
              defaultValue={previewDefaults.checkinTime}
              placeholder="2026-06-30 14:00"
            />
            <TextField
              label="培训地点"
              name="location"
              defaultValue={previewDefaults.location}
              placeholder="请输入培训地点"
            />
            <TextField
              label="联系人"
              name="contactName"
              defaultValue={previewDefaults.contactName}
              placeholder="招生办公室"
            />
            <TextField
              label="联系电话"
              name="contactPhone"
              defaultValue={previewDefaults.contactPhone}
              placeholder="010-00000000"
            />
          </div>

          <label className="mt-5 block">
            <span className="text-sm font-medium text-ink">补充说明</span>
            <textarea
              name="note"
              rows={4}
              defaultValue={previewDefaults.note}
              className="mt-2 w-full rounded-md border border-outline-variant bg-white px-4 py-3 text-sm outline-none focus:border-vermilion"
            />
          </label>

          <label className="mt-5 flex items-start gap-3 rounded-lg border border-outline-variant bg-surface-low p-4 text-sm text-ink">
            <input type="checkbox" name="confirmed" value="yes" className="mt-1 h-4 w-4" />
            <span>我已核对开班时间、地点、报到要求和通知对象，确认发送。</span>
          </label>

          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={(event) => submit("save", event.currentTarget.form!)}
              className="h-12 rounded-md border border-outline-variant bg-white px-6 text-sm font-semibold text-primary hover:bg-surface-low"
            >
              保存开班信息
            </button>
            <button
              type="button"
              onClick={(event) => submit("send", event.currentTarget.form!)}
              disabled={!canNotify}
              className="h-12 rounded-md bg-vermilion px-6 text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              发送开班通知
            </button>
          </div>
          {!canNotify ? (
            <p className="mt-3 text-sm text-muted">班次达到成班人数后才能发送开班通知。</p>
          ) : null}
        </div>

        <div className="space-y-6">
          <NotificationPreview
            formId={formId}
            trainingClassName={trainingClass.name}
            detailUrl={previewDetailUrl}
            defaults={previewDefaults}
          />

          <div className="rounded-lg border border-outline-variant bg-surface p-6 shadow-card">
            <h2 className="text-lg font-bold">通知对象</h2>
            <label className="mt-4 flex items-center gap-3 text-sm text-ink">
              <input type="checkbox" name="includeWaitlist" className="h-4 w-4" />
              同时通知候补学员
            </label>
            <p className="mt-3 text-sm text-muted">
              不勾选具体人员时，系统将通知全部正式报名学员。
            </p>
            <div className="mt-5 max-h-[440px] space-y-3 overflow-auto pr-2">
              {enrollments.map((enrollment) => (
                <label
                  key={enrollment.id}
                  className="flex items-start gap-3 rounded-md border border-outline-variant p-3 text-sm"
                >
                  <input
                    type="checkbox"
                    name="selectedEnrollmentIds"
                    value={enrollment.id}
                    className="mt-1 h-4 w-4"
                  />
                  <span>
                    <span className="font-medium text-ink">{enrollment.name}</span>
                    <span className="ml-2 text-muted">{enrollment.status}</span>
                    <span className="block text-muted">{enrollment.mobile}</span>
                  </span>
                </label>
              ))}
              {enrollments.length === 0 ? (
                <p className="rounded-md bg-surface-low px-4 py-6 text-center text-sm text-muted">
                  暂无可通知学员。
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}

function TextField({
  label,
  name,
  defaultValue,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue: string;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      <input
        name={name}
        aria-label={label}
        defaultValue={defaultValue}
        placeholder={placeholder}
        className="mt-2 h-12 w-full rounded-md border border-outline-variant bg-white px-4 text-sm outline-none focus:border-vermilion"
      />
    </label>
  );
}
