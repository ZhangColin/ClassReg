import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { PrismaClient } from "@prisma/client";
import { resetDatabaseSchema } from "@/lib/schema-sql";

let dbCounter = 0;

export async function resetTestDb() {
  dbCounter += 1;
  const dbFile = `test-${process.pid}-${Date.now()}-${dbCounter}.db`;
  const dbPath = resolve(process.cwd(), "data", dbFile);
  mkdirSync(dirname(dbPath), { recursive: true });
  if (existsSync(dbPath)) rmSync(dbPath);
  process.env.DATABASE_URL = `file:../data/${dbFile}`;

  const prisma = new PrismaClient();
  await resetDatabaseSchema(prisma);
  return prisma;
}
