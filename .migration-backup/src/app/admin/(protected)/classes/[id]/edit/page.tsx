import { notFound } from "next/navigation";
import Link from "next/link";
import { ClassForm } from "../../class-form";
import { updateClassAction } from "../../actions";
import { prisma } from "@/lib/db";

type EditAdminClassPageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditAdminClassPage({
  params,
}: EditAdminClassPageProps) {
  const { id } = await params;
  const trainingClass = await prisma.trainingClass.findUnique({ where: { id } });
  if (!trainingClass) notFound();

  return (
    <section>
      <Link href="/admin/classes" className="text-sm text-slate-600 hover:text-vermilion">
        返回班次管理
      </Link>
      <h1 className="mt-3 text-2xl font-semibold">编辑班次</h1>
      <ClassForm action={updateClassAction.bind(null, id)} trainingClass={trainingClass} />
    </section>
  );
}
