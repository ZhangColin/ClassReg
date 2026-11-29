import { Link } from "wouter";
import { ClassForm } from "@/components/admin/class-form";

export default function NewAdminClassPage() {
  return (
    <section>
      <Link
        href="/admin/classes"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-vermilion"
      >
        ← 返回班次管理
      </Link>
      <ClassForm mode="create" />
    </section>
  );
}
