import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PublicPageShell } from "@/components/public/page-shell";
import { RegistrationForm } from "@/components/public/registration-form";
import { VisitTracker } from "@/components/public/visit-tracker";
import { canRegister } from "@/components/public/progress-status";
import { prisma } from "@/lib/db";
import { getPublicClass } from "@/server/classes";

export default async function RegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ source?: string }>;
}) {
  const { id } = await params;
  const query = (await searchParams) ?? {};
  const trainingClass = await getPublicClass(prisma, id);
  if (!trainingClass || !canRegister(trainingClass.status)) notFound();

  return (
    <PublicPageShell>
      <VisitTracker
        path={`/classes/${id}/register`}
        classId={id}
        source={query.source}
      />
      <section className="border-b border-outline-variant bg-surface">
        <div className="mx-auto flex max-w-3xl items-center gap-4 px-4 py-4">
          <Link
            href={`/classes/${trainingClass.id}`}
            aria-label="返回详情"
            className="rounded-full p-2 text-muted hover:bg-surface-container hover:text-primary"
          >
            <ArrowLeft className="h-6 w-6" aria-hidden="true" />
          </Link>
          <h1 className="min-w-0 flex-1 truncate font-serif text-2xl font-bold text-primary">
            报名参加《{trainingClass.name}》
          </h1>
        </div>
      </section>
      <section className="mx-auto max-w-3xl px-4 py-8">
        <RegistrationForm
          classId={trainingClass.id}
          className={trainingClass.name}
          source={query.source}
        />
      </section>
    </PublicPageShell>
  );
}
