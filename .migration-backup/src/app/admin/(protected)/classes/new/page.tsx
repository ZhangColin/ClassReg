import Link from "next/link";
import { ClassForm } from "../class-form";
import { createClassAction } from "../actions";

export default function NewAdminClassPage() {
  return (
    <section>
      <Link href="/admin/classes" className="text-sm text-slate-600 hover:text-vermilion">
        返回班次管理
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">新建班次</h1>
      <ClassForm action={createClassAction} />
    </section>
  );
}
