import { useQuery } from "@tanstack/react-query";
import { useSearch } from "wouter";
import { Link } from "wouter";
import { PenLine } from "lucide-react";
import { ClassCard } from "@/components/public/class-card";
import { FilterBar } from "@/components/public/filter-bar";
import { PublicPageShell, useSettings } from "@/components/public/page-shell";
import { VisitTracker } from "@/components/public/visit-tracker";
import { apiGet } from "@/lib/api";

function ApplyCard() {
  return (
    <Link href="/apply" className="group block">
      <div className="flex h-full min-h-[180px] flex-col items-start justify-between rounded-2xl border-2 border-dashed border-vermilion/40 bg-vermilion/5 p-6 transition hover:border-vermilion hover:bg-vermilion/10">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-vermilion/15 text-vermilion group-hover:bg-vermilion group-hover:text-white transition">
          <PenLine className="h-5 w-5" />
        </div>
        <div className="mt-4">
          <p className="text-base font-semibold text-ink">申请定制培训班</p>
          <p className="mt-1.5 text-sm leading-6 text-muted">
            没有找到合适的班次？填写培训需求和联系方式，教务人员将与您协商安排。
          </p>
        </div>
      </div>
    </Link>
  );
}

type TrainingClass = Parameters<typeof ClassCard>[0]["trainingClass"];

export default function HomePage() {
  const { data: settingsData } = useSettings();
  const settings = settingsData?.settings ?? {};
  const siteName = settings.siteName || "国家文化和旅游干部学院培训系统";
  const siteSubtitle = settings.siteSubtitle || "2026年度自主策划培训班次报名系统";

  const search = useSearch();
  const params = new URLSearchParams(search);
  const category = params.get("category") ?? undefined;
  const keyword = params.get("q") ?? undefined;
  const source = params.get("source") ?? undefined;

  const { data } = useQuery({
    queryKey: ["public-classes", category, keyword],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (category) qs.set("category", category);
      if (keyword) qs.set("q", keyword);
      const query = qs.toString();
      return apiGet<{ classes: TrainingClass[] }>(
        `/public/classes${query ? `?${query}` : ""}`,
      );
    },
  });

  const classes = data?.classes ?? [];

  return (
    <PublicPageShell showMobileNav>
      <VisitTracker path="/" source={source} />
      <section className="mx-auto max-w-[1200px] px-4 pb-6 pt-14 text-center md:px-6 md:pb-10 md:pt-20">
        <p className="text-sm font-medium text-muted">{siteName}</p>
        <h1 className="mx-auto mt-5 max-w-3xl font-serif text-3xl font-bold leading-tight text-ink md:text-5xl">
          {siteSubtitle}
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-8 text-muted md:text-lg">
          请根据您的工作需要及专业方向，选择合适的培训班次进行报名。
        </p>
      </section>

      <section className="mx-auto max-w-[1200px] px-4 pb-24 md:px-6">
        <div className="mx-auto max-w-3xl">
          <FilterBar activeCategory={category} keyword={keyword} source={source} />
        </div>

        <div className="mt-10 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-ink">培训班次列表</h2>
          <p className="text-sm text-muted">共 {classes.length} 个班次</p>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {classes.map((trainingClass) => (
            <ClassCard key={trainingClass.id} trainingClass={trainingClass} source={source} />
          ))}
          <ApplyCard />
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
