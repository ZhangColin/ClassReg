import { ArrowLeft, BellRing, Save, Trash2 } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { Link, useParams, useLocation } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ENROLLMENT_STATUS_LABEL,
  NOTIFICATION_STATUS_LABEL,
  type EnrollmentStatus,
  type NotificationStatus,
} from "@/domain/constants";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import { formatDateTime } from "@/lib/china-time";

type Enrollment = Record<string, any>;

export default function EnrollmentDetailPage() {
  const { id, enrollmentId } = useParams<{ id: string; enrollmentId: string }>();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<{ tone: "success" | "error"; text: string } | null>(
    null,
  );

  const queryKey = ["enrollment-detail", id, enrollmentId];
  const { data } = useQuery({
    queryKey,
    queryFn: () =>
      apiGet<{ trainingClass: Record<string, any>; enrollment: Enrollment }>(
        `/admin/classes/${id}/enrollments/${enrollmentId}`,
      ),
  });

  const infoMutation = useMutation({
    mutationFn: (payload: Record<string, string>) =>
      apiPost(`/admin/classes/${id}/enrollments/${enrollmentId}/info`, payload),
    onSuccess: () => {
      setNotice({ tone: "success", text: "学员报名信息已保存。" });
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => {
      setNotice({
        tone: "error",
        text: err instanceof ApiError ? err.message : "学员报名信息保存失败",
      });
    },
  });

  const notifyMutation = useMutation({
    mutationFn: () =>
      apiPost<{ sent: number; failed: number }>(
        `/admin/classes/${id}/enrollments/${enrollmentId}/notify`,
      ),
    onSuccess: (result) => {
      setNotice({
        tone: "success",
        text: `已单独发送通知 ${result.sent} 条，失败 ${result.failed} 条。`,
      });
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err) => {
      setNotice({
        tone: "error",
        text: err instanceof ApiError ? err.message : "单独通知发送失败",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () =>
      apiPost(`/admin/classes/${id}/enrollments/${enrollmentId}/delete`),
    onSuccess: () => {
      setLocation(`/admin/classes/${id}/enrollments?deleted=1`);
    },
    onError: (err) => {
      setNotice({
        tone: "error",
        text: err instanceof ApiError ? err.message : "删除失败",
      });
    },
  });

  if (!data) {
    return <p className="text-sm text-muted">加载中…</p>;
  }

  const { trainingClass, enrollment } = data;
  const canSendNotification =
    ["READY_TO_OPEN", "NOTIFIED"].includes(trainingClass.status) &&
    enrollment.status !== "CANCELED" &&
    Boolean(
      trainingClass.plannedStartTime &&
        trainingClass.checkinTime &&
        trainingClass.location,
    );

  function onSaveInfo(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const get = (key: string) => {
      const value = formData.get(key);
      return typeof value === "string" ? value.trim() : "";
    };
    infoMutation.mutate({
      name: get("name"),
      gender: get("gender"),
      organization: get("organization"),
      position: get("position"),
      ethnicity: get("ethnicity"),
      mobile: get("mobile"),
      email: get("email"),
    });
  }

  return (
    <section>
      <div className="flex items-center gap-3">
        <Link
          href={`/admin/classes/${id}/enrollments`}
          aria-label="返回学员名单"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-surface text-ink hover:text-primary"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
        </Link>
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-ink">学员详情</p>
          <p className="mt-0.5 truncate text-xs text-muted">{trainingClass.name}</p>
        </div>
      </div>

      {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_360px]">
        <form
          onSubmit={onSaveInfo}
          className="rounded-lg border border-outline-variant bg-surface p-6 shadow-card"
        >
          <h2 className="text-lg font-bold">报名信息</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <TextField label="姓名" name="name" defaultValue={enrollment.name} />
            <label className="block text-sm font-medium text-muted">
              性别
              <select
                name="gender"
                aria-label="性别"
                defaultValue={enrollment.gender}
                className="mt-2 h-12 w-full rounded-md border border-outline-variant bg-white px-4 text-sm outline-none focus:border-vermilion"
              >
                <option value="男">男</option>
                <option value="女">女</option>
                <option value={enrollment.gender}>{enrollment.gender}</option>
              </select>
            </label>
            <TextField
              label="单位"
              name="organization"
              defaultValue={enrollment.organization}
            />
            <TextField label="职务" name="position" defaultValue={enrollment.position} />
            <TextField label="民族" name="ethnicity" defaultValue={enrollment.ethnicity} />
            <TextField label="手机" name="mobile" defaultValue={enrollment.mobile} />
            <TextField label="邮箱" name="email" defaultValue={enrollment.email ?? ""} />
          </div>
          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={infoMutation.isPending}
              className="inline-flex h-11 items-center gap-2 rounded-md bg-vermilion px-5 text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark disabled:opacity-60"
            >
              <Save aria-hidden className="h-4 w-4" />
              保存学员信息
            </button>
          </div>
        </form>

        <aside className="space-y-6">
          <div className="rounded-lg border border-outline-variant bg-surface p-6 shadow-card">
            <h2 className="text-lg font-bold">记录状态</h2>
            <dl className="mt-5 space-y-4 text-sm">
              <InfoRow
                label="报名状态"
                value={
                  ENROLLMENT_STATUS_LABEL[enrollment.status as EnrollmentStatus] ??
                  enrollment.status
                }
              />
              <InfoRow
                label="通知状态"
                value={
                  NOTIFICATION_STATUS_LABEL[
                    enrollment.notificationStatus as NotificationStatus
                  ] ?? enrollment.notificationStatus
                }
              />
              <InfoRow
                label="报名类型"
                value={
                  enrollment.registrationType === "group"
                    ? `团体报名（${enrollment.headCount} 人）`
                    : "个人报名"
                }
              />
              <InfoRow label="报名来源" value={enrollment.source} />
              <InfoRow label="设备" value={enrollment.deviceType} />
              <InfoRow label="报名时间" value={formatDateTime(enrollment.createdAt)} />
              <InfoRow label="更新时间" value={formatDateTime(enrollment.updatedAt)} />
            </dl>
          </div>

          <div className="rounded-lg border border-outline-variant bg-surface p-6 shadow-card">
            <h2 className="text-lg font-bold">单独通知</h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              使用当前班次已保存的开班时间、报到时间、地点和报到须知，向该学员单独补发短信。
            </p>
            <button
              type="button"
              onClick={() => notifyMutation.mutate()}
              disabled={!canSendNotification || notifyMutation.isPending}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md bg-vermilion px-5 text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              <BellRing aria-hidden className="h-4 w-4" />
              单独发送通知
            </button>
            {!canSendNotification ? (
              <p className="mt-3 text-sm text-muted">
                班次需达到成班并完善开班通知信息后才可发送。
              </p>
            ) : null}
          </div>

          <div className="rounded-lg border border-red-200 bg-red-50 p-6">
            <h2 className="text-lg font-bold text-vermilion">删除错误记录</h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              仅用于处理误报、测试数据或重复录入等错误记录。删除后会同步刷新班次报名人数。
            </p>
            <button
              type="button"
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-vermilion px-5 text-sm font-semibold text-vermilion hover:bg-white disabled:opacity-60"
            >
              <Trash2 aria-hidden className="h-4 w-4" />
              删除该报名记录
            </button>
          </div>
        </aside>
      </div>
    </section>
  );
}

function TextField({
  label,
  name,
  defaultValue,
}: {
  label: string;
  name: string;
  defaultValue: string;
}) {
  return (
    <label className="block text-sm font-medium text-muted">
      {label}
      <input
        name={name}
        aria-label={label}
        defaultValue={defaultValue}
        required
        className="mt-2 h-12 w-full rounded-md border border-outline-variant bg-white px-4 text-sm outline-none focus:border-vermilion"
      />
    </label>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="text-right font-medium text-ink">{value}</dd>
    </div>
  );
}

function Notice({
  tone,
  children,
}: {
  tone: "success" | "error";
  children: React.ReactNode;
}) {
  return (
    <div
      className={`mt-6 rounded-lg border px-5 py-4 text-sm ${
        tone === "success"
          ? "border-green-200 bg-green-50 text-green-700"
          : "border-red-200 bg-red-50 text-vermilion"
      }`}
    >
      {children}
    </div>
  );
}
