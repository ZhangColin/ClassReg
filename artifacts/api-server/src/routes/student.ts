import { Router, type IRouter } from "express";
import { prisma } from "@/lib/db";
import {
  createStudentSessionToken,
  studentCookieName,
  verifyPassword,
} from "@/lib/auth";
import { loadStudentSession, requireStudent } from "@/lib/session";

const router: IRouter = Router();

const STUDENT_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

router.post("/student/login", async (req, res) => {
  const body = (req.body ?? {}) as { mobile?: string; password?: string };
  const mobile = body.mobile?.trim() ?? "";
  const password = body.password ?? "";
  if (!mobile || !password) {
    res.status(400).json({ message: "请输入手机号和密码" });
    return;
  }

  const student = await prisma.student.findUnique({ where: { mobile } });
  if (!student || !(await verifyPassword(password, student.passwordHash))) {
    res.status(401).json({ message: "手机号或密码错误" });
    return;
  }

  const token = await createStudentSessionToken({
    studentId: student.id,
    mobile: student.mobile,
  });
  res.cookie(studentCookieName(), token, {
    ...STUDENT_COOKIE_OPTIONS,
    maxAge: 8 * 60 * 60 * 1000,
  });
  res.json({ ok: true });
});

router.post("/student/logout", (_req, res) => {
  res.cookie(studentCookieName(), "", { ...STUDENT_COOKIE_OPTIONS, maxAge: 0 });
  res.json({ ok: true });
});

router.get("/student/session", async (req, res) => {
  const session = await loadStudentSession(req);
  if (!session) {
    res.json({ session: null });
    return;
  }
  const student = await prisma.student.findUnique({
    where: { id: session.studentId },
    select: { id: true, mobile: true, name: true },
  });
  if (!student) {
    res.json({ session: null });
    return;
  }
  res.json({ session: { studentId: student.id, mobile: student.mobile, name: student.name } });
});

router.get("/student/enrollments", requireStudent, async (req, res) => {
  const mobile = req.studentSession!.mobile;
  const enrollments = await prisma.enrollment.findMany({
    where: { mobile },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      classId: true,
      className: true,
      status: true,
      notificationStatus: true,
      createdAt: true,
      trainingClass: {
        select: { id: true, category: true, theme: true, status: true },
      },
    },
  });
  res.json({ enrollments });
});

export default router;
