import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { getEnv } from "./env";

const cookieName = "wgxy_admin_session";
const studentCookieNameValue = "wgxy_student_session";

function secretKey() {
  return new TextEncoder().encode(getEnv().sessionSecret);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: {
  userId: string;
  role: string;
}) {
  return new SignJWT({ ...payload, kind: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secretKey());
}

export async function getSessionFromToken(token: string | undefined | null) {
  if (!token) return null;
  try {
    const verified = await jwtVerify(token, secretKey());
    const payload = verified.payload as Record<string, unknown>;
    if (payload.kind === "student") return null;
    if (typeof payload.userId !== "string" || typeof payload.role !== "string") {
      return null;
    }
    return { userId: payload.userId, role: payload.role };
  } catch {
    return null;
  }
}

export function sessionCookieName() {
  return cookieName;
}

export type StudentSessionPayload = { studentId: string; mobile: string };

export async function createStudentSessionToken(payload: StudentSessionPayload) {
  return new SignJWT({ ...payload, kind: "student" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secretKey());
}

export async function getStudentSessionFromToken(
  token: string | undefined | null,
) {
  if (!token) return null;
  try {
    const verified = await jwtVerify(token, secretKey());
    const payload = verified.payload as Record<string, unknown>;
    if (payload.kind !== "student") return null;
    if (typeof payload.studentId !== "string" || typeof payload.mobile !== "string") {
      return null;
    }
    return { studentId: payload.studentId, mobile: payload.mobile };
  } catch {
    return null;
  }
}

export function studentCookieName() {
  return studentCookieNameValue;
}
