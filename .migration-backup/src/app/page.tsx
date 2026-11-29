import { ClassCard } from "@/components/public/class-card";
import { FilterBar } from "@/components/public/filter-bar";
import { PublicPageShell } from "@/components/public/page-shell";
import { VisitTracker } from "@/components/public/visit-tracker";
import { prisma } from "@/lib/db";
import { listPublishedClasses } from "@/server/classes";

type HomeProps = {
  searchParams?: Promise<{ category?: string; q?: string; source?: string }>;
};

export default async function Home({ searchParams }: HomeProps) {
  const params = (await searchParams) ?? {};
  const classes = await listPublishedClasses(prisma, {
    category: params.category,
    keyword: params.q,
  });

  return (
    <PublicPageShell showMobileNav>
      <VisitTracker path="/" source={params.source} />
      <section className="mx-auto max-w-[1200px] px-4 pb-6 pt-14 text-center md:px-6 md:pb-10 md:pt-20">
        <p className="text-sm font-medium text-muted">国家文化和旅游干部学院</p>
        <h1 className="mx-auto mt-5 max-w-3xl font-serif text-3xl font-bold leading-tight text-ink md:text-5xl">
          2026年度自主策划培训班次报名系统
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-muted md:text-lg">
          请根据您的工作需要及专业方向，选择合适的培训班次进行报名。
        </p>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 pb-24 md:px-6">
        <div className="mx-auto max-w-3xl">
          <FilterBar
            activeCategory={params.category}
            keyword={params.q}
            source={params.source}
          />
        </div>

        <div className="mt-10 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-ink">培训班次列表</h2>
          <p className="text-sm text-muted">共 {classes.length} 个班次</p>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {classes.map((trainingClass) => (
            <ClassCard
              key={trainingClass.id}
              trainingClass={trainingClass}
              source={params.source}
            />
          ))}
        </div>

        {classes.length === 0 ? (
          <div className="mt-6 rounded border border-slate-200 bg-surface p-8 text-center text-muted">
            暂无符合条件的班次，请调整搜索条件。
          </div>
        ) : null}
      </section>
    </PublicPageShell>
  );
}
