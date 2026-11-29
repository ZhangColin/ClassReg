import { NextResponse, type NextRequest } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/request";
import { buildEnrollmentWorkbook } from "@/server/enrollments";
import { writeOperationLog } from "@/server/operation-log";

type ExportRouteProps = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, { params }: ExportRouteProps) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json({ message: "未登录" }, { status: 401 });
  }

  const { id } = await params;
  const trainingClass = await prisma.trainingClass.findUniqueOrThrow({
    where: { id },
  });
  const [buffer, enrollmentCount] = await Promise.all([
    buildEnrollmentWorkbook(prisma, id),
    prisma.enrollment.count({ where: { classId: id } }),
  ]);
  const body = buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;
  const filename = encodeURIComponent(`${trainingClass.name}-报名名单.xlsx`);
  await writeOperationLog(prisma, {
    adminUserId: session.userId,
    action: "EXPORT_ENROLLMENTS",
    targetType: "TrainingClass",
    targetId: trainingClass.id,
    summary: `导出报名名单：${trainingClass.name}（${enrollmentCount}条）`,
    ip: getClientIp(request),
  });

  return new NextResponse(body, {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${filename}`,
      "Cache-Control": "no-store",
    },
  });
}
