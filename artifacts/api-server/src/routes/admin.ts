import { Router, type IRouter, type Request } from "express";
import { prisma } from "@/lib/db";
import { getClientIp } from "@/lib/request";
import { makeQrCodeDataUrl } from "@/lib/qrcode";
import { getEnv } from "@/lib/env";
import {
  authenticateAdmin,
  createAdminUser,
  listAdminUsers,
  setAdminUserEnabled,
} from "@/server/admin-users";
import {
  listTrainingRequests,
  getTrainingRequest,
  updateTrainingRequest,
  deleteTrainingRequest,
} from "@/server/training-requests";
import {
  createSessionToken,
  sessionCookieName,
} from "@/lib/auth";
import {
  loadSession,
  requireAdmin,
  requireSuperAdmin,
} from "@/lib/session";
import {
  createTrainingClass,
  listAdminClasses,
  listClassEnrollments,
  updateEnrollmentStatus,
  updateTrainingClass,
} from "@/server/classes";
import {
  deleteEnrollmentRecord,
  getEnrollmentDetail,
  sendSingleEnrollmentNotification,
  updateEnrollmentInfo,
} from "@/server/enrollment-admin";
import { getAdminDashboard } from "@/server/dashboard";
import {
  saveClassNotificationInfo,
  sendClassNotification,
} from "@/server/notifications";
import { buildEnrollmentWorkbook } from "@/server/enrollments";
import {
  listGroupEnrollments,
  getGroupEnrollmentDetail,
} from "@/server/group-enrollments";
import { writeOperationLog } from "@/server/operation-log";

const router: IRouter = Router();

function originFromRequest(req: Request) {
  const envBase = process.env.APP_BASE_URL;
  if (envBase && /^https?:\/\//.test(envBase)) return envBase;
  const proto =
    (req.headers["x-forwarded-proto"] as string)?.split(",")[0]?.trim() ||
    req.protocol ||
    "https";
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  return `${proto}://${host}`;
}

// ---- Auth ----
router.post("/admin/login", async (req, res) => {
  const body = (req.body ?? {}) as { username?: string; password?: string };
  const admin = await authenticateAdmin(
    prisma,
    body.username?.trim() ?? "",
    body.password ?? "",
  );
  if (!admin) {
    res.status(401).json({ message: "账号或密码错误" });
    return;
  }
  const token = await createSessionToken({ userId: admin.id, role: admin.role });
  res.cookie(sessionCookieName(), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 8 * 60 * 60 * 1000,
  });
  res.json({ ok: true });
});

router.post("/admin/logout", (_req, res) => {
  res.cookie(sessionCookieName(), "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  res.json({ ok: true });
});

router.get("/admin/session", async (req, res) => {
  const session = await loadSession(req);
  if (!session) {
    res.json({ session: null });
    return;
  }
  const user = await prisma.adminUser.findUnique({
    where: { id: session.userId },
    select: { id: true, username: true, displayName: true, role: true },
  });
  res.json({ session: { ...session, user } });
});

// ---- Dashboard ----
router.get("/admin/dashboard", requireAdmin, async (_req, res) => {
  const dashboard = await getAdminDashboard(prisma);
  res.json(dashboard);
});

// ---- Classes ----
router.get("/admin/classes", requireAdmin, async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const keyword = typeof req.query.keyword === "string" ? req.query.keyword : undefined;
  const classes = await listAdminClasses(prisma, { status, keyword });
  res.json({ classes });
});

router.get("/admin/classes/:id", requireAdmin, async (req, res) => {
  const trainingClass = await prisma.trainingClass.findUnique({
    where: { id: req.params.id },
  });
  if (!trainingClass) {
    res.status(404).json({ message: "班次不存在" });
    return;
  }
  res.json({ trainingClass });
});

router.post("/admin/classes", requireAdmin, async (req, res) => {
  try {
    const created = await createTrainingClass(prisma, req.body ?? {});
    await writeOperationLog(prisma, {
      adminUserId: req.adminSession?.userId,
      action: "CREATE_CLASS",
      targetType: "TrainingClass",
      targetId: created.id,
      summary: `新建班次：${created.name}`,
      ip: getClientIp(req),
    });
    res.json({ ok: true, id: created.id });
  } catch (error) {
    res
      .status(400)
      .json({ message: error instanceof Error ? error.message : "班次保存失败" });
  }
});

router.put("/admin/classes/:id", requireAdmin, async (req, res) => {
  try {
    const updated = await updateTrainingClass(prisma, req.params.id, req.body ?? {});
    await writeOperationLog(prisma, {
      adminUserId: req.adminSession?.userId,
      action: "UPDATE_CLASS",
      targetType: "TrainingClass",
      targetId: updated.id,
      summary: `编辑班次：${updated.name}`,
      ip: getClientIp(req),
    });
    res.json({ ok: true, id: updated.id });
  } catch (error) {
    res
      .status(400)
      .json({ message: error instanceof Error ? error.message : "班次保存失败" });
  }
});

// ---- Group Enrollments (admin) ----
router.get("/admin/group-enrollments", requireAdmin, async (req, res) => {
  const classId = typeof req.query.classId === "string" ? req.query.classId : undefined;
  const groups = await listGroupEnrollments(prisma, classId ? { classId } : {});
  res.json({ groups });
});

router.get("/admin/group-enrollments/:id", requireAdmin, async (req, res) => {
  const group = await getGroupEnrollmentDetail(prisma, req.params.id);
  if (!group) {
    res.status(404).json({ message: "记录不存在" });
    return;
  }
  res.json({ group });
});

// ---- Enrollments (per class) ----
router.get(
  "/admin/classes/:id/enrollments",
  requireAdmin,
  async (req, res) => {
    const data = await listClassEnrollments(prisma, req.params.id, {
      status: typeof req.query.status === "string" ? req.query.status : undefined,
      notificationStatus:
        typeof req.query.notificationStatus === "string"
          ? req.query.notificationStatus
          : undefined,
      keyword: typeof req.query.keyword === "string" ? req.query.keyword : undefined,
      createdFrom:
        typeof req.query.createdFrom === "string" ? req.query.createdFrom : undefined,
      createdTo:
        typeof req.query.createdTo === "string" ? req.query.createdTo : undefined,
    });
    res.json(data);
  },
);

router.get(
  "/admin/classes/:id/enrollments/export",
  requireAdmin,
  async (req, res) => {
    const trainingClass = await prisma.trainingClass.findUniqueOrThrow({
      where: { id: req.params.id },
    });
    const [buffer, enrollmentCount] = await Promise.all([
      buildEnrollmentWorkbook(prisma, req.params.id),
      prisma.enrollment.count({ where: { classId: req.params.id } }),
    ]);
    const filename = encodeURIComponent(`${trainingClass.name}-报名名单.xlsx`);
    await writeOperationLog(prisma, {
      adminUserId: req.adminSession?.userId,
      action: "EXPORT_ENROLLMENTS",
      targetType: "TrainingClass",
      targetId: trainingClass.id,
      summary: `导出报名名单：${trainingClass.name}（${enrollmentCount}条）`,
      ip: getClientIp(req),
    });
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename*=UTF-8''${filename}`,
    );
    res.setHeader("Cache-Control", "no-store");
    res.send(buffer);
  },
);

router.get(
  "/admin/classes/:id/enrollments/:enrollmentId",
  requireAdmin,
  async (req, res) => {
    try {
      const data = await getEnrollmentDetail(
        prisma,
        req.params.id,
        req.params.enrollmentId,
      );
      res.json(data);
    } catch {
      res.status(404).json({ message: "报名记录不存在" });
    }
  },
);

router.post(
  "/admin/classes/:id/enrollments/:enrollmentId/status",
  requireAdmin,
  async (req, res) => {
    try {
      const status = (req.body?.status ?? "").trim();
      if (!["FORMAL", "WAITLIST", "CANCELED"].includes(status)) {
        throw new Error("无效的报名状态");
      }
      const updated = await updateEnrollmentStatus(
        prisma,
        req.params.enrollmentId,
        status,
        { expectedClassId: req.params.id },
      );
      await writeOperationLog(prisma, {
        adminUserId: req.adminSession?.userId,
        action: "UPDATE_ENROLLMENT_STATUS",
        targetType: "Enrollment",
        targetId: updated.id,
        summary: `更新学员 ${updated.name} 状态为 ${status}`,
        ip: getClientIp(req),
      });
      res.json({ ok: true });
    } catch (error) {
      res
        .status(400)
        .json({ message: error instanceof Error ? error.message : "状态更新失败" });
    }
  },
);

router.post(
  "/admin/classes/:id/enrollments/:enrollmentId/info",
  requireAdmin,
  async (req, res) => {
    try {
      const updated = await updateEnrollmentInfo(
        prisma,
        req.params.id,
        req.params.enrollmentId,
        {
          name: (req.body?.name ?? "").trim(),
          gender: (req.body?.gender ?? "").trim(),
          organization: (req.body?.organization ?? "").trim(),
          position: (req.body?.position ?? "").trim(),
          ethnicity: (req.body?.ethnicity ?? "").trim(),
          mobile: (req.body?.mobile ?? "").trim(),
          email: (req.body?.email ?? "").trim(),
        },
      );
      await writeOperationLog(prisma, {
        adminUserId: req.adminSession?.userId,
        action: "UPDATE_ENROLLMENT_INFO",
        targetType: "Enrollment",
        targetId: updated.id,
        summary: `修改学员报名信息：${updated.name}`,
        ip: getClientIp(req),
      });
      res.json({ ok: true, name: updated.name });
    } catch (error) {
      res.status(400).json({
        message: error instanceof Error ? error.message : "学员报名信息保存失败",
      });
    }
  },
);

router.post(
  "/admin/classes/:id/enrollments/:enrollmentId/delete",
  requireAdmin,
  async (req, res) => {
    try {
      const deleted = await deleteEnrollmentRecord(
        prisma,
        req.params.id,
        req.params.enrollmentId,
      );
      await writeOperationLog(prisma, {
        adminUserId: req.adminSession?.userId,
        action: "DELETE_ENROLLMENT",
        targetType: "Enrollment",
        targetId: deleted.id,
        summary: `删除错误报名记录：${deleted.name}`,
        ip: getClientIp(req),
      });
      res.json({ ok: true });
    } catch (error) {
      res
        .status(400)
        .json({ message: error instanceof Error ? error.message : "删除失败" });
    }
  },
);

router.post(
  "/admin/classes/:id/enrollments/:enrollmentId/notify",
  requireAdmin,
  async (req, res) => {
    try {
      const result = await sendSingleEnrollmentNotification(prisma, {
        classId: req.params.id,
        enrollmentId: req.params.enrollmentId,
        sentBy: req.adminSession!.userId,
      });
      await writeOperationLog(prisma, {
        adminUserId: req.adminSession?.userId,
        action: "SEND_SINGLE_ENROLLMENT_NOTIFICATION",
        targetType: "Enrollment",
        targetId: req.params.enrollmentId,
        summary: `单独发送开班通知：成功 ${result.sent} 条，失败 ${result.failed} 条`,
        ip: getClientIp(req),
      });
      res.json({ ok: true, ...result });
    } catch (error) {
      res
        .status(400)
        .json({ message: error instanceof Error ? error.message : "单独通知发送失败" });
    }
  },
);

// ---- Class notification page data + send ----
router.get(
  "/admin/classes/:id/notification",
  requireAdmin,
  async (req, res) => {
    const [trainingClass, enrollments] = await Promise.all([
      prisma.trainingClass.findUnique({ where: { id: req.params.id } }),
      prisma.enrollment.findMany({
        where: { classId: req.params.id, status: { in: ["FORMAL", "WAITLIST"] } },
        orderBy: { createdAt: "asc" },
      }),
    ]);
    if (!trainingClass) {
      res.status(404).json({ message: "班次不存在" });
      return;
    }
    res.json({ trainingClass, enrollments });
  },
);

router.post("/admin/classes/:id/notify", requireAdmin, async (req, res) => {
  const id = req.params.id;
  const body = req.body ?? {};
  const intent = (body.intent ?? "send").trim();
  const infoInput = {
    classId: id,
    startTime: (body.startTime ?? "").trim(),
    checkinTime: (body.checkinTime ?? "").trim(),
    location: (body.location ?? "").trim(),
    contactName: (body.contactName ?? "").trim(),
    contactPhone: (body.contactPhone ?? "").trim(),
    note: (body.note ?? "").trim(),
  };

  if (intent === "save") {
    try {
      await saveClassNotificationInfo(prisma, infoInput);
      await writeOperationLog(prisma, {
        adminUserId: req.adminSession?.userId,
        action: "SAVE_CLASS_NOTIFICATION_INFO",
        targetType: "TrainingClass",
        targetId: id,
        summary: "保存开班信息",
        ip: getClientIp(req),
      });
      res.json({ ok: true, saved: true });
    } catch (error) {
      res
        .status(400)
        .json({ message: error instanceof Error ? error.message : "开班信息保存失败" });
    }
    return;
  }

  if (body.confirmed !== "yes" && body.confirmed !== true) {
    res.status(400).json({ message: "请先确认通知内容" });
    return;
  }

  try {
    const selectedEnrollmentIds = Array.isArray(body.selectedEnrollmentIds)
      ? body.selectedEnrollmentIds.map((v: unknown) => String(v))
      : [];
    const result = await sendClassNotification(prisma, {
      sentBy: req.adminSession!.userId,
      includeWaitlist: body.includeWaitlist === "on" || body.includeWaitlist === true,
      selectedEnrollmentIds,
      ...infoInput,
    });
    await writeOperationLog(prisma, {
      adminUserId: req.adminSession?.userId,
      action: "SEND_CLASS_NOTIFICATION",
      targetType: "TrainingClass",
      targetId: id,
      summary: `发送开班通知：成功 ${result.sent} 条，失败 ${result.failed} 条`,
      ip: getClientIp(req),
    });
    res.json({ ok: true, ...result });
  } catch (error) {
    res
      .status(400)
      .json({ message: error instanceof Error ? error.message : "通知发送失败" });
  }
});

// ---- Logs ----
router.get("/admin/logs", requireAdmin, async (_req, res) => {
  const logs = await prisma.operationLog.findMany({
    include: {
      adminUser: {
        select: { id: true, username: true, displayName: true, role: true },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  res.json({ logs });
});

// ---- Notification logs ----
router.get("/admin/notifications", requireAdmin, async (_req, res) => {
  const logs = await prisma.notificationLog.findMany({
    include: { trainingClass: true, enrollment: true },
    orderBy: { sentAt: "desc" },
    take: 200,
  });
  res.json({ logs });
});

// ---- QR codes ----
router.get("/admin/qrcodes", requireAdmin, async (req, res) => {
  const origin = originFromRequest(req);
  const classes = await listAdminClasses(prisma);
  const homeUrl = new URL("/", origin);
  homeUrl.searchParams.set("source", "qr");
  const [homeQrCode, homeQrVisits] = await Promise.all([
    makeQrCodeDataUrl(homeUrl.toString()),
    prisma.visitEvent.count({ where: { path: "/", source: "qr" } }),
  ]);

  const rows = await Promise.all(
    classes.map(async (trainingClass) => {
      const detailUrl = new URL(`/classes/${trainingClass.id}`, origin);
      detailUrl.searchParams.set("source", "qr");
      const registerUrl = new URL(`/classes/${trainingClass.id}/register`, origin);
      registerUrl.searchParams.set("source", "qr");

      const [detailQrCode, registerQrCode, detailVisits, registerVisits] =
        await Promise.all([
          makeQrCodeDataUrl(detailUrl.toString()),
          makeQrCodeDataUrl(registerUrl.toString()),
          prisma.visitEvent.count({
            where: {
              classId: trainingClass.id,
              path: `/classes/${trainingClass.id}`,
              source: "qr",
            },
          }),
          prisma.visitEvent.count({
            where: {
              classId: trainingClass.id,
              path: `/classes/${trainingClass.id}/register`,
              source: "qr",
            },
          }),
        ]);

      return {
        trainingClass: {
          id: trainingClass.id,
          name: trainingClass.name,
          category: trainingClass.category,
        },
        detail: {
          label: "详情页二维码",
          url: detailUrl.toString(),
          qrCode: detailQrCode,
          visits: detailVisits,
        },
        register: {
          label: "报名页二维码",
          url: registerUrl.toString(),
          qrCode: registerQrCode,
          visits: registerVisits,
        },
      };
    }),
  );

  res.json({
    home: {
      url: homeUrl.toString(),
      qrCode: homeQrCode,
      visits: homeQrVisits,
    },
    rows,
  });
});

// ---- Accounts ----
router.get("/admin/accounts", requireAdmin, async (req, res) => {
  if (req.adminSession?.role !== "SUPER_ADMIN") {
    res.json({ canManage: false, users: [] });
    return;
  }
  const users = await listAdminUsers(prisma);
  res.json({ canManage: true, users });
});

router.post("/admin/accounts", requireSuperAdmin, async (req, res) => {
  try {
    const created = await createAdminUser(prisma, {
      username: (req.body?.username ?? "").trim(),
      password: (req.body?.password ?? "").trim(),
      role: (req.body?.role ?? "ADMIN").trim() || "ADMIN",
      displayName: (req.body?.displayName ?? "").trim(),
      enabled: req.body?.enabled === "on" || req.body?.enabled === true,
    });
    await writeOperationLog(prisma, {
      adminUserId: req.adminSession?.userId,
      action: "CREATE_ADMIN_USER",
      targetType: "AdminUser",
      targetId: created.id,
      summary: `新建管理员账号：${created.username}`,
      ip: getClientIp(req),
    });
    res.json({ ok: true });
  } catch (error) {
    res
      .status(400)
      .json({ message: error instanceof Error ? error.message : "管理员账号创建失败" });
  }
});

router.post(
  "/admin/accounts/:id/enabled",
  requireSuperAdmin,
  async (req, res) => {
    const enabled = req.body?.enabled === true || req.body?.enabled === "true";
    if (req.adminSession?.userId === req.params.id && !enabled) {
      res.status(400).json({ message: "不能禁用当前登录账号" });
      return;
    }
    const updated = await setAdminUserEnabled(prisma, req.params.id, enabled);
    await writeOperationLog(prisma, {
      adminUserId: req.adminSession?.userId,
      action: enabled ? "ENABLE_ADMIN_USER" : "DISABLE_ADMIN_USER",
      targetType: "AdminUser",
      targetId: updated.id,
      summary: `${enabled ? "启用" : "禁用"}管理员账号：${updated.username}`,
      ip: getClientIp(req),
    });
    res.json({ ok: true });
  },
);

// ---- Site settings ----
router.get("/admin/settings", requireAdmin, async (_req, res) => {
  const rows = await prisma.siteSetting.findMany();
  const settings: Record<string, string> = {};
  for (const row of rows) settings[row.key] = row.value;
  res.json({ settings });
});

router.put("/admin/settings", requireAdmin, async (req, res) => {
  const allowed = ["siteName", "siteSubtitle", "logoUrl", "contactPhone", "contactAddress", "footerText"];
  const body = (req.body ?? {}) as Record<string, unknown>;
  for (const key of allowed) {
    const value = typeof body[key] === "string" ? (body[key] as string).trim() : "";
    await prisma.siteSetting.upsert({
      where: { key },
      update: { value },
      create: { key, value },
    });
  }
  res.json({ ok: true });
});

// ---- Dev reset ----
router.post("/test/reset", async (_req, res) => {
  if (process.env.NODE_ENV === "production") {
    res.status(404).json({ message: "Not available" });
    return;
  }
  const { resetDatabase } = await import("@/lib/seed");
  await resetDatabase(prisma);
  res.json({ ok: true });
});

// ---- Training Requests (admin) ----
router.get("/admin/training-requests", requireAdmin, async (req, res) => {
  const status = typeof req.query.status === "string" ? req.query.status : undefined;
  const keyword = typeof req.query.q === "string" ? req.query.q : undefined;
  const requests = await listTrainingRequests(prisma, { status, keyword });
  res.json({ requests });
});

router.get("/admin/training-requests/:id", requireAdmin, async (req, res) => {
  const request = await getTrainingRequest(prisma, req.params.id);
  if (!request) {
    res.status(404).json({ message: "申请记录不存在" });
    return;
  }
  res.json({ request });
});

router.patch("/admin/training-requests/:id", requireAdmin, async (req, res) => {
  const body = req.body ?? {};
  const data: Record<string, unknown> = {};
  if (typeof body.status === "string") data.status = body.status;
  if (typeof body.adminNotes === "string") data.adminNotes = body.adminNotes;
  try {
    const updated = await updateTrainingRequest(prisma, req.params.id, data);
    res.json({ request: updated });
  } catch {
    res.status(404).json({ message: "申请记录不存在" });
  }
});

router.delete("/admin/training-requests/:id", requireAdmin, async (req, res) => {
  try {
    await deleteTrainingRequest(prisma, req.params.id);
    res.json({ ok: true });
  } catch {
    res.status(404).json({ message: "申请记录不存在" });
  }
});

// silence unused import warning for getEnv (kept for parity/future use)
void getEnv;

export default router;
