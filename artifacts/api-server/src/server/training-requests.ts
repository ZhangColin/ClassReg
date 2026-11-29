import type { PrismaClient } from "@prisma/client";
import { z } from "zod/v4";

export const trainingRequestInputSchema = z.object({
  topic: z.string().min(2, "请输入培训主题（至少2字）").max(200, "培训主题不超过200字"),
  description: z.string().min(10, "请简要描述培训需求（至少10字）").max(2000, "培训需求说明不超过2000字"),
  expectedStartDate: z.string().max(50).optional().or(z.literal("")),
  expectedDays: z
    .number()
    .int()
    .min(1, "培训天数至少1天")
    .max(365, "培训天数不超过365天")
    .optional(),
  headCount: z
    .number()
    .int()
    .min(1, "参训人数至少1人")
    .max(9999, "参训人数不超过9999人"),
  contactName: z.string().min(1, "请输入联系人姓名").max(50),
  contactOrganization: z.string().min(1, "请输入联系人单位").max(100),
  contactPosition: z.string().max(50).optional().or(z.literal("")),
  contactMobile: z
    .string()
    .regex(/^1[3-9]\d{9}$/, "请输入11位有效手机号"),
  contactEmail: z
    .string()
    .max(100)
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "请输入有效的电子邮箱")
    .optional()
    .or(z.literal("")),
});

export type TrainingRequestInput = z.infer<typeof trainingRequestInputSchema>;

export function parseTrainingRequestInput(raw: unknown):
  | { success: true; data: TrainingRequestInput }
  | { success: false; errors: Record<string, string> } {
  const result = trainingRequestInputSchema.safeParse(raw);
  if (result.success) return { success: true, data: result.data };
  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path[0]?.toString() ?? "form";
    if (!errors[key]) errors[key] = issue.message;
  }
  return { success: false, errors };
}

export async function submitTrainingRequest(
  prisma: PrismaClient,
  input: TrainingRequestInput,
) {
  return prisma.trainingRequest.create({
    data: {
      topic: input.topic,
      description: input.description,
      expectedStartDate: input.expectedStartDate || null,
      expectedDays: input.expectedDays ?? null,
      headCount: input.headCount,
      contactName: input.contactName,
      contactOrganization: input.contactOrganization,
      contactPosition: input.contactPosition || null,
      contactMobile: input.contactMobile,
      contactEmail: input.contactEmail || null,
      status: "PENDING",
    },
  });
}

export async function listTrainingRequests(
  prisma: PrismaClient,
  opts: { status?: string; keyword?: string } = {},
) {
  return prisma.trainingRequest.findMany({
    where: {
      ...(opts.status ? { status: opts.status } : {}),
      ...(opts.keyword
        ? {
            OR: [
              { topic: { contains: opts.keyword } },
              { contactName: { contains: opts.keyword } },
              { contactOrganization: { contains: opts.keyword } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getTrainingRequest(prisma: PrismaClient, id: string) {
  return prisma.trainingRequest.findUnique({ where: { id } });
}

export async function updateTrainingRequest(
  prisma: PrismaClient,
  id: string,
  data: { status?: string; adminNotes?: string },
) {
  return prisma.trainingRequest.update({ where: { id }, data });
}

export async function deleteTrainingRequest(prisma: PrismaClient, id: string) {
  return prisma.trainingRequest.delete({ where: { id } });
}
