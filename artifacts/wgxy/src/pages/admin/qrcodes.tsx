import { Download, ExternalLink, QrCode } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiGet } from "@/lib/api";

type QrEntry = {
  label: string;
  url: string;
  qrCode: string;
  visits: number;
};

type QrData = {
  home: { url: string; qrCode: string; visits: number };
  rows: Array<{
    trainingClass: { id: string; name: string; category: string };
    detail: QrEntry;
    register: QrEntry;
  }>;
};

export default function AdminQrcodesPage() {
  const { data } = useQuery({
    queryKey: ["admin-qrcodes"],
    queryFn: () => apiGet<QrData>("/admin/qrcodes"),
  });

  if (!data) {
    return <p className="text-sm text-muted">加载中…</p>;
  }

  const { home, rows } = data;

  return (
    <section>
      <article className="grid gap-5 rounded-lg border border-outline-variant bg-surface p-5 shadow-card md:grid-cols-[180px_1fr]">
        <QrImage src={home.qrCode} alt="总报名入口二维码" fileName="总报名入口二维码.png" />
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted">总报名入口</p>
          <h2 className="mt-1 text-xl font-bold text-ink">
            年度自主策划培训班次报名入口
          </h2>
          <p className="mt-3 break-all rounded bg-surface-low p-3 text-xs leading-5 text-muted">
            {home.url}
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <span className="rounded bg-vermilion-soft px-3 py-2 text-primary">
              扫码访问 {home.visits}
            </span>
          </div>
          <QrActions qrCode={home.qrCode} url={home.url} fileName="总报名入口二维码.png" />
        </div>
      </article>

      <div className="mt-7 grid gap-5">
        {rows.map(({ trainingClass, detail, register }) => (
          <article
            key={trainingClass.id}
            className="rounded-lg border border-outline-variant bg-surface p-5 shadow-card"
          >
            <div>
              <p className="text-xs font-medium text-muted">{trainingClass.category}</p>
              <h2 className="mt-1 text-lg font-bold text-ink">{trainingClass.name}</h2>
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <ClassQrCard trainingClassName={trainingClass.name} {...detail} />
              <ClassQrCard trainingClassName={trainingClass.name} {...register} />
            </div>
          </article>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="mt-7 rounded-lg border border-outline-variant bg-surface p-8 text-center text-muted">
          暂无班次，创建班次后可生成报名二维码。
        </div>
      ) : null}
    </section>
  );
}

function ClassQrCard({
  trainingClassName,
  label,
  url,
  qrCode,
  visits,
}: {
  trainingClassName: string;
  label: string;
  url: string;
  qrCode: string;
  visits: number;
}) {
  return (
    <div className="grid gap-5 rounded-md border border-outline-variant bg-surface-low p-4 sm:grid-cols-[150px_1fr]">
      <QrImage
        src={qrCode}
        alt={`${trainingClassName} ${label}`}
        fileName={`${trainingClassName}-${label}.png`}
      />
      <div className="min-w-0">
        <h3 className="font-bold text-ink">{label}</h3>
        <p className="mt-3 break-all rounded bg-white p-3 text-xs leading-5 text-muted">
          {url}
        </p>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <span className="rounded bg-vermilion-soft px-3 py-2 text-primary">
            扫码访问 {visits}
          </span>
        </div>
        <QrActions
          qrCode={qrCode}
          url={url}
          fileName={`${trainingClassName}-${label}.png`}
        />
      </div>
    </div>
  );
}

function QrImage({
  src,
  alt,
  fileName,
}: {
  src: string;
  alt: string;
  fileName: string;
}) {
  return (
    <a
      href={src}
      download={fileName}
      className="block rounded border border-outline-variant bg-white p-3"
    >
      <img src={src} alt={alt} width={128} height={128} className="h-32 w-32" />
    </a>
  );
}

function QrActions({
  qrCode,
  url,
  fileName,
}: {
  qrCode: string;
  url: string;
  fileName: string;
}) {
  return (
    <div className="mt-5 flex flex-wrap gap-3">
      <a
        href={qrCode}
        download={fileName}
        className="inline-flex items-center gap-2 rounded bg-vermilion px-4 py-2 text-sm font-semibold text-white hover:bg-vermilion-dark"
      >
        <Download aria-hidden className="h-4 w-4" />
        下载
      </a>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-2 rounded border border-outline-variant px-4 py-2 text-sm font-semibold text-primary hover:bg-white"
      >
        <ExternalLink aria-hidden className="h-4 w-4" />
        打开
      </a>
    </div>
  );
}
