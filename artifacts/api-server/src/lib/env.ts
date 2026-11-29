const DEV = process.env.NODE_ENV !== "production";

export function getEnv() {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret && !DEV) {
    throw new Error("SESSION_SECRET environment variable must be set in production");
  }

  return {
    databaseUrl: process.env.DATABASE_URL ?? "file:../data/app.db",
    appBaseUrl: process.env.APP_BASE_URL ?? "http://127.0.0.1:3000",
    sessionSecret: sessionSecret ?? "dev-only-insecure-secret-do-not-use-in-production",
    adminInitialUsername: process.env.ADMIN_INITIAL_USERNAME ?? "admin",
    adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD ?? "ChangeMe123!",
    schoolContactName: process.env.SCHOOL_CONTACT_NAME ?? "招生办公室",
    schoolContactPhone: process.env.SCHOOL_CONTACT_PHONE ?? "010-00000000",
    smsProvider: process.env.SMS_PROVIDER ?? "simulated",
  };
}
