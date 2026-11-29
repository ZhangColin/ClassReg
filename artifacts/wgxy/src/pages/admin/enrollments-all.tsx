import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

type AdminClass = Record<string, any>;

export default function AdminEnrollmentsIndexPage() {
  const { data } = useQuery({
    queryKey: ["admin-classes-all"],
    queryFn: () => apiGet<{ classes: AdminClass[] }>("/admin/classes"),
  });

  const classes = data?.classes ?? [];

  return (
    <section>
      <div className="overflow-x-auto rounded-lg border border-outline-variant bg-surface shadow-card">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-surface-low text-muted">
            <tr>
              <th className="px-6 py-4 font-semibold">班次名称</th>
              <th className="px-6 py-4 font-semibold">类型</th>
              <th className="px-6 py-4 font-semibold">正式人数</th>
              <th className="px-6 py-4 font-semibold">候补人数</th>
              <th className="px-6 py-4 text-right font-semibold">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-outline-variant">
            {classes.map((trainingClass) => (
              <tr key={trainingClass.id}>
                <td className="px-6 py-5 font-medium">{trainingClass.name}</td>
                <td className="px-6 py-5 text-muted">{trainingClass.category}</td>
                <td className="px-6 py-5 text-muted">
                  {trainingClass.currentFormalCount}
                </td>
                <td className="px-6 py-5 text-muted">
                  {trainingClass.currentWaitlistCount}
                </td>
                <td className="px-6 py-5 text-right">
                  <Link
                    className="font-medium text-primary"
                    href={`/admin/classes/${trainingClass.id}/enrollments`}
                  >
                    查看名单
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
