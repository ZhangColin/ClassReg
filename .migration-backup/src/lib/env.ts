export function getEnv() {
  return {
    databaseUrl: process.env.DATABASE_URL ?? "file:../data/app.db",
    appBaseUrl: process.env.APP_BASE_URL ?? "http://127.0.0.1:3000",
    sessionSecret:
      process.env.SESSION_SECRET ??
      "development-session-secret-change-before-release",
    adminInitialUsername: process.env.ADMIN_INITIAL_USERNAME ?? "admin",
    adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD ?? "ChangeMe123!",
    schoolContactName: process.env.SCHOOL_CONTACT_NAME ?? "招生办公室",
    schoolContactPhone: process.env.SCHOOL_CONTACT_PHONE ?? "010-00000000",
    smsProvider: process.env.SMS_PROVIDER ?? "simulated",
  };
}
