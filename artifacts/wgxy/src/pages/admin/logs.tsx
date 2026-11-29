import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";
import { formatDateTime } from "@/lib/china-time";

type OperationLog = Record<string, any>;

export default function AdminLogsPage() {
  const { data } = useQuery({
    queryKey: ["admin-logs"],
    queryFn: () => apiGet<{ logs: OperationLog[] }>("/admin/logs"),
  });

  const logs = data?.logs ?? [];

  return (
    <section>
      <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface shadow-card">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="bg-surface-low text-muted">
            <tr>
              <th className="px-6 py-4 font-semibold">时间</th>
              <th className="px-6 py-4 font-semibold">管理员</th>
              <th className="px-6 py-4 font-semibold">动作</th>
              <th className="px-6 py-4 font-semibold">对象</th>
              <th className="px-6 py-4 font-semibold">摘要</th>
              <th className="px-6 py-4 font-semibold">IP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {logs.map((log) => (
              <tr key={log.id}>
                <td className="px-6 py-5 text-muted">{formatDateTime(log.createdAt)}</td>
                <td className="px-6 py-5 text-muted">
                  {log.adminUser?.displayName ?? log.adminUserId ?? "-"}
                </td>
                <td className="px-6 py-5 font-medium text-primary">{log.action}</td>
                <td className="px-6 py-5 text-muted">{log.targetType}</td>
                <td className="px-6 py-5 text-ink">{log.summary}</td>
                <td className="px-6 py-5 text-muted">{log.ip ?? "-"}</td>
              </tr>
            ))}
            {logs.length === 0 ? (
              <tr>
                <td className="px-6 py-12 text-center text-muted" colSpan={6}>
                  暂无操作日志
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </section>
  );
}
