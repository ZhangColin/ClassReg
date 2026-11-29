import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { formatDateTime } from "@/lib/china-time";

type NotificationLog = Record<string, any>;

function statusClass(status: string) {
  if (status === "SENT") return "bg-green-50 text-green-700";
  if (status === "FAILED") return "bg-red-50 text-vermilion";
  return "bg-surface-container text-muted";
}

export default function AdminNotificationsPage() {
  const { data } = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: () => apiGet<{ logs: NotificationLog[] }>("/admin/notifications"),
  });

  const logs = data?.logs ?? [];

  return (
    <section>
      <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface shadow-card">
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
                <td className="px-6 py-5 text-muted">{formatDateTime(log.sentAt)}</td>
                <td className="px-6 py-5 font-medium text-ink">
                  {log.trainingClass?.name}
                </td>
                <td className="px-6 py-5 text-muted">{log.enrollment?.name}</td>
                <td className="px-6 py-5 text-muted">{log.mobile}</td>
                <td className="px-6 py-5 text-muted">{log.channel}</td>
                <td className="px-6 py-5">
                  <span
                    className={`rounded-md px-3 py-1.5 text-xs font-medium ${statusClass(
                      log.status,
                    )}`}
                  >
                    {log.status === "SENT"
                      ? "已发送"
                      : log.status === "FAILED"
                        ? "发送失败"
                        : log.status}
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
