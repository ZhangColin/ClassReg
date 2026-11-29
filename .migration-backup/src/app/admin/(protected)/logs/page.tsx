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

export default async function AdminLogsPage() {
  const logs = await prisma.operationLog.findMany({
    include: { adminUser: true },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <section>
      <h1 className="text-2xl font-bold">操作日志</h1>
      <p className="mt-2 text-sm text-muted">
        展示最近 200 条后台关键操作，包含导出、通知发送和名单调整。
      </p>

      <div className="mt-7 overflow-x-auto rounded-lg border border-outline-variant bg-surface shadow-card">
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
                <td className="px-6 py-5 text-muted">{formatDate(log.createdAt)}</td>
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
