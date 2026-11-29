import Link from "next/link";
import { Search } from "lucide-react";
import { CLASS_CATEGORIES } from "@/domain/constants";

export function FilterBar({
  activeCategory,
  keyword,
  source,
}: {
  activeCategory?: string;
  keyword?: string;
  source?: string;
}) {
  const queryFor = (category?: string) => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (keyword) params.set("q", keyword);
    if (source) params.set("source", source);
    const query = params.toString();
    return query ? `/?${query}` : "/";
  };

  return (
    <div className="rounded border border-border-subtle border-slate-200 bg-surface p-5 shadow-card">
      <form className="grid gap-3 sm:grid-cols-[1fr_auto]" action="/">
        {activeCategory ? <input type="hidden" name="category" value={activeCategory} /> : null}
        {source ? <input type="hidden" name="source" value={source} /> : null}
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-outline" />
          <input
            name="q"
            defaultValue={keyword}
            placeholder="搜索班次名称、主题..."
            className="w-full rounded border border-outline-variant bg-surface-low py-3 pl-12 pr-4 text-sm text-ink placeholder:text-muted/70 focus:border-vermilion focus:bg-surface"
          />
        </div>
        <button
          type="submit"
          className="rounded bg-vermilion px-5 py-3 text-sm font-semibold text-white hover:bg-vermilion-dark"
        >
          搜索
        </button>
      </form>
      <nav className="mt-5 flex flex-wrap gap-2" aria-label="班次分类">
        <Link
          href={queryFor()}
          className={`rounded-full border px-4 py-2 text-sm ${
            !activeCategory
              ? "border-vermilion bg-vermilion-soft/40 text-vermilion"
              : "border-outline-variant bg-surface text-muted"
          }`}
        >
          全部类型
        </Link>
        {CLASS_CATEGORIES.map((category) => (
          <Link
            key={category}
            href={queryFor(category)}
            className={`rounded-full border px-4 py-2 text-sm ${
              activeCategory === category
                ? "border-vermilion bg-vermilion-soft/40 text-vermilion"
                : "border-outline-variant bg-surface text-muted"
            }`}
          >
            {category}
          </Link>
        ))}
      </nav>
    </div>
  );
}
