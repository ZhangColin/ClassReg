import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Users } from "lucide-react";
import { PublicPageShell } from "@/components/public/page-shell";
import { apiGet } from "@/lib/api";

type GroupEnrollmentResult = {
  id: string;
  className: string;
  status: string;
  memberCount: number;
  noticeToken: string;
};

export default function GroupEnrollSuccessPage() {
  const { id = "" } = useParams();

  const { data, isLoading } = useQuery({
    queryKey: ["group-enrollment", id],
    queryFn: () =>
      apiGet<{ group: GroupEnrollmentResult }>(`/public/group-enrollments/${id}`),
    retry: false,
  });

  return (
    <PublicPageShell>
      <div className="mx-auto max-w-[600px] px-4 py-16 text-center md:px-6">
        <div className="flex justify-center">
          <CheckCircle2 className="h-16 w-16 text-green-500" aria-hidden />
        </div>
        <h1 className="mt-6 font-serif text-3xl font-bold text-ink">
          团体报名提交成功
        </h1>
        {isLoading ? (
          <p className="mt-4 text-muted">加载中…</p>
        ) : data?.group ? (
          <>
            <p className="mt-4 text-lg text-muted">{data.group.className}</p>
            <div className="mt-6 flex justify-center gap-2 text-sm text-muted">
              <Users className="h-5 w-5" aria-hidden />
              共 {data.group.memberCount} 名参训学员已登记
            </div>
            <div className="mt-8 rounded-xl border border-slate-200 bg-surface p-6 text-sm leading-7 text-muted shadow-card">
              <p>您的团体报名已提交，学院将在审核通过后统一发送开班通知。</p>
              <p className="mt-2">如有疑问请联系招生办公室。</p>
            </div>
          </>
        ) : null}
      </div>
    </PublicPageShell>
  );
}
