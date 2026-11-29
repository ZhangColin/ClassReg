import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { getEnv } from "./env";

const cookieName = "wgxy_admin_session";

function secretKey() {
  return new TextEncoder().encode(getEnv().sessionSecret);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: { userId: string; role: string }) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secretKey());
}

export async function readSessionToken(token: string) {
  const verified = await jwtVerify(token, secretKey());
  return verified.payload as { userId: string; role: string };
}

export async function getCurrentSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(cookieName)?.value;
  if (!token) return null;

  try {
    return await readSessionToken(token);
  } catch {
    return null;
  }
}

export function sessionCookieName() {
  return cookieName;
}
