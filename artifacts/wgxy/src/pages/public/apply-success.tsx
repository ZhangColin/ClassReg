import { Link, useSearch } from "wouter";
import { CheckCircle } from "lucide-react";
import { PublicPageShell } from "@/components/public/page-shell";

export default function ApplySuccessPage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const id = params.get("id");

  return (
    <PublicPageShell>
      <div className="mx-auto max-w-[560px] px-4 py-20 text-center">
        <CheckCircle className="mx-auto h-14 w-14 text-green-600" />
        <h1 className="mt-6 font-serif text-2xl font-bold text-ink">申请已提交</h1>
        <p className="mt-4 text-base leading-7 text-muted">
          您的培训申请已成功提交，教务人员将尽快与您取得联系，请保持手机畅通。
        </p>
        {id ? (
          <p className="mt-3 text-xs text-muted/70">申请编号：{id}</p>
        ) : null}
        <div className="mt-10 flex flex-col items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-vermilion px-8 py-3 text-sm font-semibold text-white shadow-card hover:bg-vermilion-dark"
          >
            返回培训班次列表
          </Link>
          <Link
            href="/apply"
            className="text-sm text-muted hover:text-primary"
          >
            再提交一个申请
          </Link>
        </div>
      </div>
    </PublicPageShell>
  );
}
