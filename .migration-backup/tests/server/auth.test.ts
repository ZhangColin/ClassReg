import { describe, expect, it } from "vitest";
import {
  createSessionToken,
  hashPassword,
  readSessionToken,
  verifyPassword,
} from "@/lib/auth";

describe("admin auth helpers", () => {
  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("ChangeMe123!");
    expect(hash).not.toBe("ChangeMe123!");
    await expect(verifyPassword("ChangeMe123!", hash)).resolves.toBe(true);
    await expect(verifyPassword("WrongPassword", hash)).resolves.toBe(false);
  });

  it("signs and reads a session token", async () => {
    const token = await createSessionToken({
      userId: "u1",
      role: "SUPER_ADMIN",
    });
    const session = await readSessionToken(token);
    expect(session.userId).toBe("u1");
    expect(session.role).toBe("SUPER_ADMIN");
  });
});
