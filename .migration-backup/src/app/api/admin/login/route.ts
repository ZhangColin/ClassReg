import { NextResponse, type NextRequest } from "next/server";
import { createSessionToken, sessionCookieName } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { authenticateAdmin } from "@/server/admin-users";

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { username?: string; password?: string };
  const admin = await authenticateAdmin(
    prisma,
    body.username?.trim() ?? "",
    body.password ?? "",
  );

  if (!admin) {
    return NextResponse.json({ message: "账号或密码错误" }, { status: 401 });
  }

  const token = await createSessionToken({ userId: admin.id, role: admin.role });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookieName(), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });

  return response;
}
