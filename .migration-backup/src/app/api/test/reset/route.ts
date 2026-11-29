import { PrismaClient } from "@prisma/client";
import { NextResponse } from "next/server";
import { seedDatabase } from "../../../../../prisma/seed";
import { getEnv } from "@/lib/env";
import { resetDatabaseSchema } from "@/lib/schema-sql";

export async function POST() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ message: "Not available" }, { status: 404 });
  }

  process.env.DATABASE_URL ??= getEnv().databaseUrl;
  const prisma = new PrismaClient();
  await resetDatabaseSchema(prisma);
  await seedDatabase(prisma);
  await prisma.$disconnect();

  return NextResponse.json({ ok: true });
}
