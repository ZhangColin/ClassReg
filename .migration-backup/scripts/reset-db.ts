import { PrismaClient } from "@prisma/client";
import { seedDatabase } from "../prisma/seed";
import { getEnv } from "../src/lib/env";
import { resetDatabaseSchema } from "../src/lib/schema-sql";

process.env.DATABASE_URL ??= getEnv().databaseUrl;

const prisma = new PrismaClient();

resetDatabaseSchema(prisma)
  .then(() => seedDatabase(prisma))
  .then(async () => {
    await prisma.$disconnect();
    console.log("Database reset and seeded");
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
