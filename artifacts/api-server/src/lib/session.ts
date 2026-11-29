import type { NextFunction, Request, Response } from "express";
import {
  getSessionFromToken,
  getStudentSessionFromToken,
  sessionCookieName,
  studentCookieName,
} from "./auth";

export type AdminSession = { userId: string; role: string };
export type StudentSession = { studentId: string; mobile: string };

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      adminSession?: AdminSession | null;
      studentSession?: StudentSession | null;
    }
  }
}

export async function loadSession(req: Request) {
  const token = req.cookies?.[sessionCookieName()] as string | undefined;
  const session = await getSessionFromToken(token);
  req.adminSession = session;
  return session;
}

export async function requireAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = await loadSession(req);
  if (!session) {
    res.status(401).json({ message: "未登录" });
    return;
  }
  next();
}

export async function loadStudentSession(req: Request) {
  const token = req.cookies?.[studentCookieName()] as string | undefined;
  const session = await getStudentSessionFromToken(token);
  req.studentSession = session;
  return session;
}

export async function requireStudent(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = await loadStudentSession(req);
  if (!session) {
    res.status(401).json({ message: "未登录" });
    return;
  }
  next();
}

export async function requireSuperAdmin(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const session = await loadSession(req);
  if (!session) {
    res.status(401).json({ message: "未登录" });
    return;
  }
  if (session.role !== "SUPER_ADMIN") {
    res.status(403).json({ message: "仅超级管理员可执行该操作" });
    return;
  }
  next();
}
