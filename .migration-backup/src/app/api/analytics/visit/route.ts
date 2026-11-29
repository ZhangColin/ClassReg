import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { trackVisitEvent } from "@/server/analytics";

type VisitPayload = {
  path?: unknown;
  classId?: unknown;
  source?: unknown;
};

export async function POST(request: NextRequest) {
  let payload: VisitPayload;
  try {
    payload = (await request.json()) as VisitPayload;
  } catch {
    return NextResponse.json({ message: "Invalid payload" }, { status: 400 });
  }

  if (typeof payload.path !== "string" || !payload.path.startsWith("/")) {
    return NextResponse.json({ message: "Invalid path" }, { status: 400 });
  }

  await trackVisitEvent(prisma, {
    path: payload.path.slice(0, 200),
    classId: typeof payload.classId === "string" ? payload.classId : undefined,
    source: typeof payload.source === "string" ? payload.source : undefined,
    headers: request.headers,
  });

  return new NextResponse(null, { status: 204 });
}
