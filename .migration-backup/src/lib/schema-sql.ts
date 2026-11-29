import type { PrismaClient } from "@prisma/client";

const dropStatements = [
  'DROP TABLE IF EXISTS "NotificationLog"',
  'DROP TABLE IF EXISTS "OperationLog"',
  'DROP TABLE IF EXISTS "AdminReminder"',
  'DROP TABLE IF EXISTS "VisitEvent"',
  'DROP TABLE IF EXISTS "Enrollment"',
  'DROP TABLE IF EXISTS "TrainingClass"',
  'DROP TABLE IF EXISTS "AdminUser"',
];

const createStatements = [
  `CREATE TABLE "TrainingClass" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "theme" TEXT NOT NULL,
    "targetAudience" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "courseDirection" TEXT NOT NULL,
    "enrollmentStartTime" DATETIME,
    "enrollmentEndTime" DATETIME,
    "minOpenCount" INTEGER NOT NULL DEFAULT 40,
    "maxFormalCount" INTEGER NOT NULL DEFAULT 40,
    "waitlistEnabled" BOOLEAN NOT NULL DEFAULT true,
    "currentFormalCount" INTEGER NOT NULL DEFAULT 0,
    "currentWaitlistCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "contactName" TEXT NOT NULL,
    "contactPhone" TEXT NOT NULL,
    "plannedStartTime" DATETIME,
    "checkinTime" DATETIME,
    "location" TEXT,
    "durationDays" INTEGER,
    "fee" TEXT,
    "checkinNotice" TEXT,
    "attachmentUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE TABLE "Enrollment" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "classId" TEXT NOT NULL,
    "className" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "gender" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "ethnicity" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'FORMAL',
    "notificationStatus" TEXT NOT NULL DEFAULT 'UNSENT',
    "source" TEXT NOT NULL DEFAULT 'direct',
    "deviceType" TEXT NOT NULL DEFAULT 'unknown',
    "ip" TEXT,
    "noticeToken" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Enrollment_classId_fkey" FOREIGN KEY ("classId") REFERENCES "TrainingClass" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE "NotificationLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "classId" TEXT NOT NULL,
    "enrollmentId" TEXT NOT NULL,
    "mobile" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "failReason" TEXT,
    "sentBy" TEXT NOT NULL,
    "sentAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NotificationLog_classId_fkey" FOREIGN KEY ("classId") REFERENCES "TrainingClass" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "NotificationLog_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "Enrollment" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "displayName" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
  )`,
  `CREATE TABLE "OperationLog" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "adminUserId" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT,
    "summary" TEXT NOT NULL,
    "ip" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "OperationLog_adminUserId_fkey" FOREIGN KEY ("adminUserId") REFERENCES "AdminUser" ("id") ON DELETE SET NULL ON UPDATE CASCADE
  )`,
  `CREATE TABLE "AdminReminder" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "classId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "readAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AdminReminder_classId_fkey" FOREIGN KEY ("classId") REFERENCES "TrainingClass" ("id") ON DELETE CASCADE ON UPDATE CASCADE
  )`,
  `CREATE TABLE "VisitEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "path" TEXT NOT NULL,
    "classId" TEXT,
    "source" TEXT NOT NULL,
    "deviceType" TEXT NOT NULL,
    "ipHash" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  'CREATE INDEX "TrainingClass_category_status_idx" ON "TrainingClass"("category", "status")',
  'CREATE UNIQUE INDEX "Enrollment_noticeToken_key" ON "Enrollment"("noticeToken")',
  'CREATE INDEX "Enrollment_classId_status_createdAt_idx" ON "Enrollment"("classId", "status", "createdAt")',
  'CREATE UNIQUE INDEX "Enrollment_classId_mobile_key" ON "Enrollment"("classId", "mobile")',
  'CREATE INDEX "NotificationLog_classId_sentAt_idx" ON "NotificationLog"("classId", "sentAt")',
  'CREATE UNIQUE INDEX "AdminUser_username_key" ON "AdminUser"("username")',
  'CREATE INDEX "VisitEvent_path_classId_createdAt_idx" ON "VisitEvent"("path", "classId", "createdAt")',
];

export async function resetDatabaseSchema(prisma: PrismaClient) {
  await prisma.$executeRawUnsafe("PRAGMA foreign_keys = OFF");
  for (const statement of dropStatements) {
    await prisma.$executeRawUnsafe(statement);
  }
  for (const statement of createStatements) {
    await prisma.$executeRawUnsafe(statement);
  }
  await prisma.$executeRawUnsafe("PRAGMA foreign_keys = ON");
}
