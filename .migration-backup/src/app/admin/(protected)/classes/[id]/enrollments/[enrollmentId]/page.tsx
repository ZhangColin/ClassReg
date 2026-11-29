import { ArrowLeft, BellRing, Save, Trash2 } from "lucide-react";
import Link from "next/link";
import type React from "react";
import {
  ENROLLMENT_STATUS_LABEL,
  NOTIFICATION_STATUS_LABEL,
  type EnrollmentStatus,
  type NotificationStatus,
} from "@/domain/constants";
import { prisma } from "@/lib/db";
import { getEnrollmentDetail } from "@/server/enrollment-admin";
import {
  deleteEnrollmentRecordAction,
  sendSingleEnrollmentNotificationAction,
  updateEnrollmentInfoAction,
} from "../../../actions";

type EnrollmentDetailPageProps = {
  params: Promise<{ id: string; enrollmentId: string }>;
  searchParams?: Promise<{
    saved?: string;
    sent?: string;
    failed?: string;
    error?: string;
    name?: string;
  }>;
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default async function EnrollmentDetailPage({
  params,
  searchParams,
}: EnrollmentDetailPageProps) {
  const { id, enrollmentId } = await params;
  const query = (await searchParams) ?? {};
  const { trainingClass, enrollment } = await getEnrollmentDetail(
    prisma,
    id,
    enrollmentId,
  );
  const canSendNotification =
    ["READY_TO_OPEN", "NOTIFIED"].includes(trainingClass.status) &&
    enrollment.status !== "CANCELED" &&
    Boolean(
      trainingClass.plannedStartTime &&
        trainingClass.checkinTime &&
        trainingClass.location,
    );

  return (
    <section>
      <div className="flex items-center gap-4">
        <Link
          href={`/admin/classes/${id}/enrollments`}
          aria-label="返回学员名单"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant bg-surface text-ink hover:text-primary"
        >
          <ArrowLeft aria-hidden className="h-5 w-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">学员详情</h1>
          <p className="mt-2 text-sm text-muted">{trainingClass.name}</p>
        </div>
      </div>

      {query.saved ? (
        <Notice tone="success">学员报名信息已保存。</Notice>
      ) : null}
      {query.sent ? (
        <Notice tone="success">
          已单独发送通知 {query.sent} 条，失败 {query.failed ?? 0} 条。
        </Notice>
      ) : null}
      {query.error ? <Notice tone="error">{query.error}</Notice> : null}

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_360px]">
        <form
          action={updateEnrollmentInfoAction.bind(null, id, enrollment.id)}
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
            <TextField
              label="职务"
              name="position"
              defaultValue={enrollment.position}
            />
            <TextField
              label="民族"
              name="ethnicity"
              defaultValue={enrollment.ethnicity}
            />
            <TextField
              label="手机"
              name="mobile"
              defaultValue={enrollment.mobile}
            />
          </div>
          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              className="inline-flex h-11 items-center gap-2 rounded-md bg-vermilion px-5 text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark"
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
                  ENROLLMENT_STATUS_LABEL[
                    enrollment.status as EnrollmentStatus
                  ] ?? enrollment.status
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
              <InfoRow label="报名来源" value={enrollment.source} />
              <InfoRow label="设备" value={enrollment.deviceType} />
              <InfoRow label="报名时间" value={formatDate(enrollment.createdAt)} />
              <InfoRow label="更新时间" value={formatDate(enrollment.updatedAt)} />
            </dl>
          </div>

          <form
            action={sendSingleEnrollmentNotificationAction.bind(
              null,
              id,
              enrollment.id,
            )}
            className="rounded-lg border border-outline-variant bg-surface p-6 shadow-card"
          >
            <h2 className="text-lg font-bold">单独通知</h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              使用当前班次已保存的开班时间、报到时间、地点和报到须知，向该学员单独补发短信。
            </p>
            <button
              type="submit"
              disabled={!canSendNotification}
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
          </form>

          <form
            action={deleteEnrollmentRecordAction.bind(null, id, enrollment.id)}
            className="rounded-lg border border-red-200 bg-red-50 p-6"
          >
            <h2 className="text-lg font-bold text-vermilion">删除错误记录</h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              仅用于处理误报、测试数据或重复录入等错误记录。删除后会同步刷新班次报名人数。
            </p>
            <button
              type="submit"
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-vermilion px-5 text-sm font-semibold text-vermilion hover:bg-white"
            >
              <Trash2 aria-hidden className="h-4 w-4" />
              删除该报名记录
            </button>
          </form>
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
