import { Router, type IRouter } from "express";
import { prisma } from "@/lib/db";
import { assertRateLimit } from "@/lib/rate-limit";
import {
  getClientIp,
  getDeviceType,
  headerReaderFromRequest,
} from "@/lib/request";
import { getPublicClass, listPublishedClasses } from "@/server/classes";
import { registerForClass } from "@/server/enrollments";
import { trackVisitEvent } from "@/server/analytics";
import {
  parseTrainingRequestInput,
  submitTrainingRequest,
} from "@/server/training-requests";
import {
  buildGroupEnrollmentTemplate,
  submitGroupEnrollment,
} from "@/server/group-enrollments";

const router: IRouter = Router();

// Public site settings
router.get("/public/settings", async (_req, res) => {
  const rows = await prisma.siteSetting.findMany();
  const settings: Record<string, string> = {};
  for (const row of rows) settings[row.key] = row.value;
  res.json({ settings });
});

// Public class listing (home page)
router.get("/public/classes", async (req, res) => {
  const category =
    typeof req.query.category === "string" ? req.query.category : undefined;
  const keyword = typeof req.query.q === "string" ? req.query.q : undefined;
  const classes = await listPublishedClasses(prisma, { category, keyword });
  res.json({ classes });
});

// Public class detail
router.get("/public/classes/:id", async (req, res) => {
  const trainingClass = await getPublicClass(prisma, req.params.id);
  if (!trainingClass) {
    res.status(404).json({ message: "班次不存在或不可报名" });
    return;
  }
  res.json({ trainingClass });
});

// Enrollment result (success / waitlist pages)
router.get("/public/enrollments/:id", async (req, res) => {
  const enrollment = await prisma.enrollment.findUnique({
    where: { id: req.params.id },
    include: { trainingClass: true },
  });
  if (!enrollment) {
    res.status(404).json({ message: "报名记录不存在" });
    return;
  }
  res.json({ enrollment });
});

// Notice page by token
router.get("/public/notice/:token", async (req, res) => {
  const enrollment = await prisma.enrollment.findUnique({
    where: { noticeToken: req.params.token },
    include: { trainingClass: true },
  });
  if (!enrollment) {
    res.status(404).json({ message: "通知不存在" });
    return;
  }
  res.json({ enrollment, trainingClass: enrollment.trainingClass });
});

// Register for a class
router.post("/enrollments", async (req, res) => {
  try {
    const body = req.body ?? {};
    const ip = getClientIp(req);
    assertRateLimit(`enroll:${ip}`, 10, 60_000);

    const enrollment = await registerForClass(prisma, {
      ...body,
      deviceType:
        body.deviceType ?? getDeviceType(req.headers["user-agent"] as string),
      ip,
    });

    res.json({ id: enrollment.id, status: enrollment.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "报名提交失败";
    const errors =
      typeof error === "object" && error && "errors" in error
        ? (error as { errors: unknown }).errors
        : undefined;
    res.status(400).json({ message, errors });
  }
});

// Prefill: look up most recent enrollment for a mobile number
router.get("/public/students/prefill", async (req, res) => {
  const mobile = typeof req.query.mobile === "string" ? req.query.mobile.trim() : "";
  if (!/^1[3-9]\d{9}$/.test(mobile)) {
    res.json({ profile: null });
    return;
  }
  const last = await prisma.enrollment.findFirst({
    where: { mobile },
    orderBy: { createdAt: "desc" },
    select: {
      name: true,
      gender: true,
      organization: true,
      position: true,
      ethnicity: true,
      email: true,
    },
  });
  res.json({ profile: last ?? null });
});

// Group enrollment template download
router.get("/public/group-enrollment/template", (_req, res) => {
  const buf = buildGroupEnrollmentTemplate();
  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", 'attachment; filename="team-enrollment-template.xlsx"');
  res.send(buf);
});

// Group enrollment submit (JSON body with classId + members array)
router.post("/public/group-enrollments", async (req, res) => {
  try {
    const body = req.body ?? {};
    const ip = getClientIp(req);
    assertRateLimit(`group-enroll:${ip}`, 5, 60_000);
    const result = await submitGroupEnrollment(prisma, {
      classId: body.classId,
      members: body.members,
      source: body.source ?? "direct",
      deviceType: body.deviceType ?? getDeviceType(req.headers["user-agent"] as string),
      ip,
    });
    res.json({ id: result.id, status: result.status, memberCount: result.memberCount });
  } catch (error) {
    const message = error instanceof Error ? error.message : "提交失败";
    res.status(400).json({ message });
  }
});

// Group enrollment result page data
router.get("/public/group-enrollments/:id", async (req, res) => {
  const group = await prisma.groupEnrollment.findUnique({
    where: { id: req.params.id },
    select: { id: true, className: true, status: true, memberCount: true, noticeToken: true },
  });
  if (!group) {
    res.status(404).json({ message: "记录不存在" });
    return;
  }
  res.json({ group });
});

// Submit training request
router.post("/training-requests", async (req, res) => {
  const body = req.body ?? {};
  const parsed = parseTrainingRequestInput(body);
  if (!parsed.success) {
    res.status(400).json({ message: "申请信息校验失败", errors: parsed.errors });
    return;
  }
  try {
    const record = await submitTrainingRequest(prisma, parsed.data);
    res.json({ id: record.id });
  } catch {
    res.status(500).json({ message: "提交失败，请稍后重试" });
  }
});

// Analytics visit
router.post("/analytics/visit", async (req, res) => {
  const payload = req.body ?? {};
  if (typeof payload.path !== "string" || !payload.path.startsWith("/")) {
    res.status(400).json({ message: "Invalid path" });
    return;
  }

  await trackVisitEvent(prisma, {
    path: payload.path.slice(0, 200),
    classId: typeof payload.classId === "string" ? payload.classId : undefined,
    source: typeof payload.source === "string" ? payload.source : undefined,
    headers: headerReaderFromRequest(req),
  });

  res.status(204).end();
});

export default router;
