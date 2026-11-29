import Image from "next/image";
import Link from "next/link";
import { Download, ExternalLink, QrCode } from "lucide-react";
import { prisma } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { makeQrCodeDataUrl } from "@/lib/qrcode";
import { listAdminClasses } from "@/server/classes";

export default async function AdminQrcodesPage() {
  const origin = getEnv().appBaseUrl;
  const classes = await listAdminClasses(prisma);
  const homeUrl = new URL("/", origin);
  homeUrl.searchParams.set("source", "qr");
  const [homeQrCode, homeQrVisits] = await Promise.all([
    makeQrCodeDataUrl(homeUrl.toString()),
    prisma.visitEvent.count({ where: { path: "/", source: "qr" } }),
  ]);

  const rows = await Promise.all(
    classes.map(async (trainingClass) => {
      const detailUrl = new URL(`/classes/${trainingClass.id}`, origin);
      detailUrl.searchParams.set("source", "qr");
      const registerUrl = new URL(
        `/classes/${trainingClass.id}/register`,
        origin,
      );
      registerUrl.searchParams.set("source", "qr");

      const [detailQrCode, registerQrCode, detailVisits, registerVisits] =
        await Promise.all([
          makeQrCodeDataUrl(detailUrl.toString()),
          makeQrCodeDataUrl(registerUrl.toString()),
          prisma.visitEvent.count({
            where: {
              classId: trainingClass.id,
              path: `/classes/${trainingClass.id}`,
              source: "qr",
            },
          }),
          prisma.visitEvent.count({
            where: {
              classId: trainingClass.id,
              path: `/classes/${trainingClass.id}/register`,
              source: "qr",
            },
          }),
        ]);

      return {
        trainingClass,
        detail: {
          label: "详情页二维码",
          url: detailUrl.toString(),
          qrCode: detailQrCode,
          visits: detailVisits,
        },
        register: {
          label: "报名页二维码",
          url: registerUrl.toString(),
          qrCode: registerQrCode,
          visits: registerVisits,
        },
      };
    }),
  );

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <QrCode aria-hidden className="h-7 w-7 text-primary" />
          <div>
            <h1 className="text-2xl font-bold">二维码</h1>
            <p className="mt-1 text-sm text-muted">
              支持总报名入口、班次详情页和班次报名页二维码，并按二维码来源统计访问。
            </p>
          </div>
        </div>
      </div>

      <article className="mt-7 grid gap-5 rounded-lg border border-outline-variant bg-surface p-5 shadow-card md:grid-cols-[180px_1fr]">
        <QrImage
          src={homeQrCode}
          alt="总报名入口二维码"
          fileName="总报名入口二维码.png"
        />
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted">总报名入口</p>
          <h2 className="mt-1 text-xl font-bold text-ink">年度自主策划培训班次报名入口</h2>
          <p className="mt-3 break-all rounded bg-surface-low p-3 text-xs leading-5 text-muted">
            {homeUrl.toString()}
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <span className="rounded bg-vermilion-soft px-3 py-2 text-primary">
              扫码访问 {homeQrVisits}
            </span>
          </div>
          <QrActions
            qrCode={homeQrCode}
            url={homeUrl.toString()}
            fileName="总报名入口二维码.png"
          />
        </div>
      </article>

      <div className="mt-7 grid gap-5">
        {rows.map(({ trainingClass, detail, register }) => (
          <article
            key={trainingClass.id}
            className="rounded-lg border border-outline-variant bg-surface p-5 shadow-card"
          >
            <div>
              <p className="text-xs font-medium text-muted">
                {trainingClass.category}
              </p>
              <h2 className="mt-1 text-lg font-bold text-ink">
                {trainingClass.name}
              </h2>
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
      <Image
        src={src}
        alt={alt}
        width={128}
        height={128}
        unoptimized
        className="h-32 w-32"
      />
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
      <Link
        href={url}
        className="inline-flex items-center gap-2 rounded border border-outline-variant px-4 py-2 text-sm font-semibold text-primary hover:bg-white"
      >
        <ExternalLink aria-hidden className="h-4 w-4" />
        打开
      </Link>
    </div>
  );
}
