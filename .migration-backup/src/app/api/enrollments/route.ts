import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { assertRateLimit } from "@/lib/rate-limit";
import { getClientIp, getDeviceType } from "@/lib/request";
import { registerForClass } from "@/server/enrollments";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const ip = getClientIp(request);
    assertRateLimit(`enroll:${ip}`, 10, 60_000);

    const enrollment = await registerForClass(prisma, {
      ...body,
      deviceType: body.deviceType ?? getDeviceType(request.headers.get("user-agent")),
      ip,
    });

    return NextResponse.json({ id: enrollment.id, status: enrollment.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "报名提交失败";
    const errors =
      typeof error === "object" && error && "errors" in error
        ? (error as { errors: unknown }).errors
        : undefined;

    return NextResponse.json({ message, errors }, { status: 400 });
  }
}
