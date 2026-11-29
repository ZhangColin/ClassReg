import { useState, useRef } from "react";
import { Link, useParams, useSearch, useLocation } from "wouter";
import * as XLSX from "xlsx";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  SendHorizontal,
  Upload,
  Users,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { PublicPageShell } from "@/components/public/page-shell";
import { VisitTracker } from "@/components/public/visit-tracker";
import { apiGet, apiPost, ApiError } from "@/lib/api";
import NotFound from "@/pages/not-found";

type TrainingClass = {
  id: string;
  name: string;
  status: string;
  groupEnrollmentEnabled: boolean;
  contactName: string;
  contactPhone: string;
};

type Member = {
  name: string;
  gender: string;
  ethnicity: string;
  organization: string;
  position: string;
  mobile: string;
  idNumber?: string;
  email?: string;
};

type ParseError = { row: number; field: string; message: string };

const MOBILE_RE = /^1[3-9]\d{9}$/;
const ID_RE = /^\d{17}[\dX]$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const apiBase = import.meta.env.BASE_URL.replace(/\/$/, "");
const TEMPLATE_URL = `${apiBase}/api/public/group-enrollment/template`;

export default function GroupRegisterPage() {
  const { id = "" } = useParams();
  const search = useSearch();
  const source = new URLSearchParams(search).get("source") ?? undefined;
  const [, setLocation] = useLocation();

  const [members, setMembers] = useState<Member[] | null>(null);
  const [parseErrors, setParseErrors] = useState<ParseError[]>([]);
  const [fileName, setFileName] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [pending, setPending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["public-class", id],
    queryFn: () => apiGet<{ trainingClass: TrainingClass }>(`/public/classes/${id}`),
    retry: false,
  });

  if (isLoading) {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-[1200px] px-4 py-16 text-center text-muted">加载中…</div>
      </PublicPageShell>
    );
  }

  if (isError || !data?.trainingClass) return <NotFound />;

  const trainingClass = data.trainingClass;

  if (!trainingClass.groupEnrollmentEnabled) {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-[700px] px-4 py-16 text-center text-muted">该班次未开启团体报名。</div>
      </PublicPageShell>
    );
  }

  const canRegister = ["PUBLISHED", "READY_TO_OPEN"].includes(trainingClass.status);
  if (!canRegister) {
    return (
      <PublicPageShell>
        <div className="mx-auto max-w-[700px] px-4 py-16 text-center text-muted">该班次当前不可报名。</div>
      </PublicPageShell>
    );
  }

  const backHref = `/classes/${id}`;

  function parseExcel(file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const buf = e.target?.result as ArrayBuffer;
        const wb = XLSX.read(buf, { type: "array" });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: string[][] = XLSX.utils.sheet_to_json(ws, {
          header: 1,
          defval: "",
        }) as string[][];

        if (rows.length < 2) {
          setParseErrors([{ row: 0, field: "文件", message: "Excel 无数据行" }]);
          setMembers(null);
          return;
        }

        const dataRows = rows.slice(1); // skip header
        const parsedMembers: Member[] = [];
        const errors: ParseError[] = [];

        dataRows.forEach((row, idx) => {
          const rowNum = idx + 2;
          const [name, gender, ethnicity, organization, position, mobile, idNumber, email] =
            row.map((v) => String(v ?? "").trim());

          if (!name && !mobile) return;

          const rowErrors: ParseError[] = [];

          if (!name) rowErrors.push({ row: rowNum, field: "姓名", message: `第${rowNum}行姓名不能为空` });
          if (!gender) rowErrors.push({ row: rowNum, field: "性别", message: `第${rowNum}行性别不能为空` });
          if (!ethnicity) rowErrors.push({ row: rowNum, field: "民族", message: `第${rowNum}行民族不能为空` });
          if (!organization) rowErrors.push({ row: rowNum, field: "单位", message: `第${rowNum}行单位不能为空` });
          if (!position) rowErrors.push({ row: rowNum, field: "职务", message: `第${rowNum}行职务不能为空` });
          if (!mobile) {
            rowErrors.push({ row: rowNum, field: "手机号", message: `第${rowNum}行手机号不能为空` });
          } else if (!MOBILE_RE.test(mobile)) {
            rowErrors.push({ row: rowNum, field: "手机号", message: `第${rowNum}行手机号格式不正确（11位大陆手机号）` });
          }
          if (idNumber && !ID_RE.test(idNumber)) {
            rowErrors.push({ row: rowNum, field: "身份证号", message: `第${rowNum}行身份证号格式不正确（18位）` });
          }
          if (email && !EMAIL_RE.test(email)) {
            rowErrors.push({ row: rowNum, field: "邮箱", message: `第${rowNum}行邮箱格式不正确` });
          }

          if (rowErrors.length > 0) {
            errors.push(...rowErrors);
          } else {
            parsedMembers.push({
              name, gender, ethnicity, organization, position, mobile,
              idNumber: idNumber || undefined,
              email: email || undefined,
            });
          }
        });

        setParseErrors(errors);
        setMembers(errors.length === 0 ? parsedMembers : null);
      } catch {
        setParseErrors([{ row: 0, field: "文件", message: "文件解析失败，请确认使用标准 Excel 模板" }]);
        setMembers(null);
      }
    };
    reader.readAsArrayBuffer(file);
  }

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setMembers(null);
    setParseErrors([]);
    setSubmitError("");
    parseExcel(file);
  }

  async function onSubmit() {
    if (!members || members.length < 2) return;
    setPending(true);
    setSubmitError("");
    try {
      const result = await apiPost<{ id: string; status: string; memberCount: number }>(
        "/public/group-enrollments",
        {
          classId: id,
          members,
          source: source ?? "web",
          deviceType: /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent) ? "mobile" : "desktop",
        },
      );
      setPending(false);
      setLocation(`/group-enrollments/${result.id}/success`);
    } catch (error) {
      setPending(false);
      setSubmitError(error instanceof ApiError ? error.message : "提交失败，请稍后重试");
    }
  }

  const contactPerson = members?.[0];
  const formalMembers = members?.slice(1) ?? [];

  return (
    <PublicPageShell>
      <VisitTracker path={`/classes/${id}/group-register`} classId={id} source={source} />

      <section className="mx-auto max-w-[900px] px-4 py-5 md:px-6">
        <Link
          href={backHref}
          className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:text-vermilion-dark"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          返回班次详情
        </Link>
      </section>

      <main className="mx-auto max-w-[900px] space-y-6 px-4 pb-16 md:px-6">
        {/* 班次信息 */}
        <div className="rounded-xl border border-slate-200 bg-surface p-6 shadow-card">
          <div className="flex items-center gap-3">
            <Users className="h-6 w-6 text-primary" aria-hidden />
            <div>
              <p className="text-sm text-muted">团体报名班次</p>
              <h1 className="font-serif text-xl font-bold text-ink">{trainingClass.name}</h1>
            </div>
          </div>
          <div className="mt-4 rounded border border-outline-variant bg-[#fdfcf8] p-3 text-sm text-muted">
            咨询：{trainingClass.contactName} {trainingClass.contactPhone}
          </div>
        </div>

        {/* 操作说明 */}
        <div className="rounded-xl border border-blue-100 bg-blue-50 p-5 text-sm leading-7 text-blue-800">
          <p className="font-semibold">团体报名流程说明</p>
          <ol className="mt-2 list-inside list-decimal space-y-1">
            <li>下载标准 Excel 模板，按表头填写所有参训人员信息</li>
            <li><strong>第一行</strong>填写<strong>团队联系人</strong>（不计入正式名额）</li>
            <li>第二行起填写实际参训学员（每人占一行）</li>
            <li>上传填写完成的 Excel，系统自动校验后提交</li>
          </ol>
        </div>

        {/* 第一步：下载模板 */}
        <div className="rounded-xl border border-slate-200 bg-surface p-6 shadow-card">
          <h2 className="font-semibold text-ink">第一步：下载填写模板</h2>
          <p className="mt-1 text-sm text-muted">请使用标准模板，确保字段完整，否则无法导入。</p>
          <a
            href={TEMPLATE_URL}
            download="团体报名模板.xlsx"
            className="mt-4 inline-flex items-center gap-2 rounded-lg border border-vermilion px-5 py-2.5 text-sm font-semibold text-vermilion hover:bg-vermilion/5"
          >
            <Download className="h-4 w-4" aria-hidden />
            下载 Excel 模板
          </a>
        </div>

        {/* 第二步：上传文件 */}
        <div className="rounded-xl border border-slate-200 bg-surface p-6 shadow-card">
          <h2 className="font-semibold text-ink">第二步：上传填写好的 Excel</h2>
          <p className="mt-1 text-sm text-muted">仅支持 .xlsx / .xls 格式，大小不超过 5MB。</p>

          <label className="mt-4 flex cursor-pointer flex-col items-center gap-3 rounded-lg border-2 border-dashed border-slate-300 px-6 py-8 text-muted transition hover:border-vermilion hover:text-vermilion">
            <Upload className="h-8 w-8" aria-hidden />
            <span className="text-sm font-medium">
              {fileName ? fileName : "点击选择 Excel 文件"}
            </span>
            <input
              ref={fileRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={onFileChange}
            />
          </label>
        </div>

        {/* 校验错误 */}
        {parseErrors.length > 0 ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5">
            <div className="flex items-center gap-2 font-semibold text-vermilion">
              <AlertCircle className="h-5 w-5" aria-hidden />
              发现 {parseErrors.length} 个问题，请修正后重新上传
            </div>
            <ul className="mt-3 space-y-1 text-sm text-vermilion">
              {parseErrors.map((e, i) => (
                <li key={i}>• {e.message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* 预览表格 */}
        {members && members.length >= 2 ? (
          <div className="rounded-xl border border-green-200 bg-green-50 p-5">
            <div className="flex items-center gap-2 font-semibold text-green-700">
              <CheckCircle2 className="h-5 w-5" aria-hidden />
              校验通过：识别到 {formalMembers.length} 名参训学员，1 名联系人
            </div>

            {/* 联系人 */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-muted">联系人（不计入名额）</p>
              {contactPerson ? (
                <MemberRow member={contactPerson} isContact />
              ) : null}
            </div>

            {/* 正式学员 */}
            <div className="mt-4">
              <p className="mb-2 text-xs font-medium text-muted">参训学员（共 {formalMembers.length} 人）</p>
              <div className="space-y-2">
                {formalMembers.map((m, i) => (
                  <MemberRow key={i} member={m} index={i + 1} />
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* 提交错误 */}
        {submitError ? (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-vermilion">
            {submitError}
          </div>
        ) : null}

        {/* 提交按钮 */}
        <button
          type="button"
          disabled={!members || members.length < 2 || pending}
          onClick={onSubmit}
          className="flex w-full items-center justify-center gap-3 rounded-lg bg-vermilion px-5 py-4 text-base font-bold text-white shadow-card hover:bg-vermilion-dark disabled:opacity-50"
        >
          {pending ? "提交中…" : "确认提交团体报名"}
          <SendHorizontal className="h-5 w-5" aria-hidden />
        </button>
        <p className="text-center text-xs text-muted">
          提交即视为同意学院为培训报名、教务管理等目的收集和使用上述人员信息。
        </p>
      </main>
    </PublicPageShell>
  );
}

function MemberRow({
  member,
  isContact = false,
  index,
}: {
  member: Member;
  isContact?: boolean;
  index?: number;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">
      <span className="font-medium text-ink">
        {isContact ? "联系人" : `${index}.`} {member.name}
      </span>
      <span className="text-muted">{member.gender}</span>
      <span className="text-muted">{member.ethnicity}</span>
      <span className="text-muted">{member.organization}</span>
      <span className="text-muted">{member.position}</span>
      <span className="text-muted">{member.mobile}</span>
      {member.idNumber ? <span className="text-muted">{member.idNumber}</span> : null}
      {member.email ? <span className="text-muted">{member.email}</span> : null}
    </div>
  );
}
