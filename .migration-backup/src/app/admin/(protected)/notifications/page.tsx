import { prisma } from "@/lib/db";

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function statusClass(status: string) {
  if (status === "SENT") return "bg-green-50 text-green-700";
  if (status === "FAILED") return "bg-red-50 text-vermilion";
  return "bg-surface-container text-muted";
}

export default async function AdminNotificationsPage() {
  const logs = await prisma.notificationLog.findMany({
    include: { trainingClass: true, enrollment: true },
    orderBy: { sentAt: "desc" },
    take: 200,
  });

  return (
    <section>
      <h1 className="text-2xl font-bold">通知记录</h1>
      <p className="mt-2 text-sm text-muted">
        展示最近 200 条开班通知发送结果。
      </p>

      <div className="mt-7 overflow-x-auto rounded-lg border border-outline-variant bg-surface shadow-card">
        <table className="w-full min-w-[1040px] text-left text-sm">
          <thead className="bg-surface-low text-muted">
            <tr>
              <th className="px-6 py-4 font-semibold">发送时间</th>
              <th className="px-6 py-4 font-semibold">班次</th>
              <th className="px-6 py-4 font-semibold">学员</th>
              <th className="px-6 py-4 font-semibold">手机</th>
              <th className="px-6 py-4 font-semibold">渠道</th>
              <th className="px-6 py-4 font-semibold">状态</th>
              <th className="px-6 py-4 font-semibold">失败原因</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="px-6 py-5 text-muted">{formatDate(log.sentAt)}</td>
                <td className="px-6 py-5 font-medium text-ink">
                  {log.trainingClass.name}
                </td>
                <td className="px-6 py-5 text-muted">{log.enrollment.name}</td>
                <td className="px-6 py-5 text-muted">{log.mobile}</td>
                <td className="px-6 py-5 text-muted">{log.channel}</td>
                <td className="px-6 py-5">
                  <span className={`rounded-md px-3 py-1.5 text-xs font-medium ${statusClass(log.status)}`}>
                    {log.status === "SENT" ? "已发送" : log.status === "FAILED" ? "发送失败" : log.status}
                  </span>
                </td>
                <td className="px-6 py-5 text-muted">{log.failReason ?? "-"}</td>
              </tr>
            ))}
            {logs.length === 0 ? (
              <tr>
                <td className="px-6 py-12 text-center text-muted" colSpan={7}>
                  暂无通知发送记录
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
