import { Link, useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { ClassForm } from "@/components/admin/class-form";
import { apiGet } from "@/lib/api";

export default function EditAdminClassPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading } = useQuery({
    queryKey: ["admin-class", id],
    queryFn: () => apiGet<{ trainingClass: Record<string, any> }>(`/admin/classes/${id}`),
  });

  return (
    <section>
      <Link
        href="/admin/classes"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-vermilion"
      >
        ← 返回班次管理
      </Link>
      {isLoading ? (
        <p className="mt-6 text-sm text-muted">加载中…</p>
      ) : data?.trainingClass ? (
        <ClassForm mode="edit" id={id} trainingClass={data.trainingClass} />
      ) : (
        <p className="mt-6 text-sm text-muted">班次不存在。</p>
      )}
    </section>
  );
}
