# Training Registration System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build, verify, and package the 文干院 2026 自主策划培训班次报名系统 MVP from the approved PRD design.

**Architecture:** A single Next.js App Router application hosts the public registration experience, admin console, route-handler APIs, and server actions. Prisma manages a SQLite database by default, with domain services isolating enrollment, capacity, notification, QR code, export, auth, and analytics rules so tests can prove the PRD behavior before pages call them.

**Tech Stack:** Next.js, React, TypeScript, Tailwind CSS, Prisma, SQLite, Vitest, Playwright, xlsx, qrcode, bcryptjs, jose, Docker, pnpm.

---

## Scope Check

The approved spec includes public H5/PC registration, admin operations, notifications, QR codes, exports, analytics, and release packaging. These pieces share the same data model and acceptance journey, so this is a single end-to-end MVP plan split into independently testable vertical tasks.

## File Structure

Create or modify these files:

- `package.json`: scripts, dependencies, and project metadata.
- `pnpm-lock.yaml`: generated dependency lockfile.
- `next.config.mjs`: Next.js configuration.
- `tsconfig.json`: TypeScript configuration.
- `tailwind.config.ts`: Tailwind content and theme settings.
- `postcss.config.mjs`: Tailwind PostCSS integration.
- `eslint.config.mjs`: lint configuration.
- `vitest.config.ts`: unit and integration test configuration.
- `playwright.config.ts`: end-to-end test configuration.
- `.env.example`: documented runtime configuration.
- `Dockerfile`: production container build.
- `docker-compose.yml`: local production-like deployment.
- `README.md`: setup, test, and release instructions.
- `prisma/schema.prisma`: database models and constraints.
- `prisma/seed.ts`: 17 editable seed training classes and initial admin.
- `scripts/reset-db.ts`: deterministic local/test database reset.
- `scripts/smoke.ts`: release smoke checks.
- `src/domain/constants.ts`: enums, labels, category lists, ethnicities, and status text.
- `src/domain/validation.ts`: registration, class, notification, and admin validation.
- `src/domain/capacity.ts`: formal/waitlist allocation and class status transitions.
- `src/domain/notification.ts`: notification content and recipient selection.
- `src/domain/export.ts`: Excel row shaping and headers.
- `src/lib/db.ts`: Prisma singleton.
- `src/lib/env.ts`: environment parsing.
- `src/lib/auth.ts`: password hashing, session signing, session reading.
- `src/lib/request.ts`: IP, device, and source helpers.
- `src/lib/qrcode.ts`: QR code generation.
- `src/lib/rate-limit.ts`: simple submission throttling.
- `src/server/classes.ts`: class queries and mutations.
- `src/server/enrollments.ts`: registration and enrollment management.
- `src/server/notifications.ts`: notification send workflow and logs.
- `src/server/analytics.ts`: dashboard and tracking stats.
- `src/server/admin-users.ts`: admin account management.
- `src/server/operation-log.ts`: admin action logging.
- `src/server/sms.ts`: simulated SMS adapter and provider boundary.
- `src/app/layout.tsx`: root layout and metadata.
- `src/app/globals.css`: global styles.
- `src/app/page.tsx`: public class list.
- `src/app/classes/[id]/page.tsx`: public class detail.
- `src/app/classes/[id]/register/page.tsx`: public registration form.
- `src/app/enrollments/[id]/success/page.tsx`: formal registration success.
- `src/app/enrollments/[id]/waitlist/page.tsx`: waitlist success.
- `src/app/notice/[token]/page.tsx`: notification detail.
- `src/app/admin/login/page.tsx`: admin login.
- `src/app/admin/layout.tsx`: protected admin shell.
- `src/app/admin/page.tsx`: dashboard.
- `src/app/admin/classes/page.tsx`: class management.
- `src/app/admin/classes/new/page.tsx`: create class.
- `src/app/admin/classes/[id]/edit/page.tsx`: edit class.
- `src/app/admin/classes/[id]/enrollments/page.tsx`: enrollment list.
- `src/app/admin/enrollments/[id]/page.tsx`: enrollment detail.
- `src/app/admin/classes/[id]/notification/page.tsx`: notification editor.
- `src/app/admin/notifications/page.tsx`: notification logs.
- `src/app/admin/qrcodes/page.tsx`: QR code management.
- `src/app/admin/users/page.tsx`: admin users.
- `src/app/admin/logs/page.tsx`: operation logs.
- `src/app/api/enrollments/route.ts`: public registration API.
- `src/app/api/admin/login/route.ts`: login API.
- `src/app/api/admin/logout/route.ts`: logout API.
- `src/app/api/admin/classes/route.ts`: class API.
- `src/app/api/admin/classes/[id]/route.ts`: class detail API.
- `src/app/api/admin/enrollments/[id]/route.ts`: enrollment mutation API.
- `src/app/api/admin/classes/[id]/export/route.ts`: Excel export.
- `src/app/api/admin/classes/[id]/notify/route.ts`: notification send API.
- `src/app/api/admin/qrcode/route.ts`: QR code API.
- `tests/domain/*.test.ts`: pure domain unit tests.
- `tests/server/*.test.ts`: database-backed service tests.
- `tests/e2e/*.spec.ts`: browser acceptance tests.
- `tests/helpers/test-db.ts`: isolated test database helpers.
- `tests/helpers/assert-excel.ts`: Excel parsing assertions.

## Task 1: Project Foundation

**Files:**
- Create: `package.json`
- Create: `next.config.mjs`
- Create: `tsconfig.json`
- Create: `tailwind.config.ts`
- Create: `postcss.config.mjs`
- Create: `eslint.config.mjs`
- Create: `vitest.config.ts`
- Create: `playwright.config.ts`
- Create: `.env.example`
- Create: `src/app/layout.tsx`
- Create: `src/app/globals.css`
- Create: `src/app/page.tsx`
- Modify: `.gitignore`

- [ ] **Step 1: Create the package manifest**

Create `package.json` with these scripts and dependencies:

```json
{
  "name": "wgxy-training-registration",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "prisma generate && next build",
    "start": "next start",
    "lint": "next lint",
    "test": "vitest run",
    "test:watch": "vitest",
    "e2e": "playwright test",
    "db:generate": "prisma generate",
    "db:migrate": "prisma migrate dev",
    "db:reset": "tsx scripts/reset-db.ts",
    "db:seed": "tsx prisma/seed.ts",
    "smoke": "tsx scripts/smoke.ts"
  },
  "dependencies": {
    "@prisma/client": "^5.22.0",
    "bcryptjs": "^2.4.3",
    "clsx": "^2.1.1",
    "jose": "^5.9.6",
    "next": "^15.0.3",
    "qrcode": "^1.5.4",
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "tailwind-merge": "^2.5.4",
    "xlsx": "^0.18.5",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@playwright/test": "^1.49.0",
    "@types/bcryptjs": "^2.4.6",
    "@types/node": "^22.9.0",
    "@types/qrcode": "^1.5.5",
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "autoprefixer": "^10.4.20",
    "eslint": "^9.15.0",
    "eslint-config-next": "^15.0.3",
    "postcss": "^8.4.49",
    "prisma": "^5.22.0",
    "tailwindcss": "^3.4.15",
    "tsx": "^4.19.2",
    "typescript": "^5.6.3",
    "vitest": "^2.1.5"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run: `pnpm install`

Expected: exits `0` and creates `pnpm-lock.yaml`.

- [ ] **Step 3: Create framework config files**

Create:

```ts
// next.config.mjs
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "2mb"
    }
  }
};

export default nextConfig;
```

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["dom", "dom.iterable", "es2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
  "exclude": ["node_modules"]
}
```

```ts
// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1f2933",
        vermilion: "#b42318",
        pine: "#0f766e",
        gold: "#b7791f"
      }
    }
  },
  plugins: []
};

export default config;
```

```js
// postcss.config.mjs
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {}
  }
};
```

```js
// eslint.config.mjs
import next from "eslint-config-next";

export default [...next];
```

```ts
// vitest.config.ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/helpers/setup.ts"]
  },
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname
    }
  }
});
```

```ts
// playwright.config.ts
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3000",
    trace: "on-first-retry"
  },
  webServer: {
    command: "pnpm dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: true,
    timeout: 120000
  },
  projects: [
    { name: "desktop-chrome", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile-chrome", use: { ...devices["Pixel 5"] } }
  ]
});
```

- [ ] **Step 4: Create environment example**

Create `.env.example`:

```bash
DATABASE_URL="file:./data/app.db"
APP_BASE_URL="http://127.0.0.1:3000"
SESSION_SECRET="replace-with-at-least-32-random-characters"
ADMIN_INITIAL_USERNAME="admin"
ADMIN_INITIAL_PASSWORD="ChangeMe123!"
SCHOOL_CONTACT_NAME="招生办公室"
SCHOOL_CONTACT_PHONE="010-00000000"
SMS_PROVIDER="simulated"
SMS_ACCESS_KEY=""
SMS_ACCESS_SECRET=""
SMS_SIGN_NAME="文干院"
SMS_TEMPLATE_ID=""
```

- [ ] **Step 5: Create a minimal page and global styles**

Create `src/app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "文干院自主培训班次报名系统",
  description: "2026年度自主策划培训班次报名"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
```

Create `src/app/globals.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  color: #1f2933;
  background: #f7f4ef;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  font-family: "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", Arial, sans-serif;
}

a {
  color: inherit;
  text-decoration: none;
}
```

Create `src/app/page.tsx`:

```tsx
export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-2xl font-semibold">2026年度自主策划培训班次报名</h1>
      <p className="mt-3 text-sm text-slate-600">系统初始化完成后将展示培训班次列表。</p>
    </main>
  );
}
```

- [ ] **Step 6: Verify the scaffold**

Run: `pnpm lint`

Expected: exits `0`.

Run: `pnpm build`

Expected: exits `0` and builds the initial app.

- [ ] **Step 7: Commit**

```bash
git add .
git commit -m "chore: scaffold nextjs training registration app"
```

## Task 2: Domain Rules With Unit Tests

**Files:**
- Create: `src/domain/constants.ts`
- Create: `src/domain/validation.ts`
- Create: `src/domain/capacity.ts`
- Create: `src/domain/notification.ts`
- Create: `src/domain/export.ts`
- Create: `tests/helpers/setup.ts`
- Create: `tests/domain/validation.test.ts`
- Create: `tests/domain/capacity.test.ts`
- Create: `tests/domain/notification.test.ts`
- Create: `tests/domain/export.test.ts`

- [ ] **Step 1: Write failing validation tests**

Create `tests/helpers/setup.ts`:

```ts
import { expect } from "vitest";

expect.extend({});
```

Create `tests/domain/validation.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { parseRegistrationInput } from "@/domain/validation";

const validInput = {
  classId: "class-1",
  name: "张三",
  gender: "男",
  organization: "北京市文化和旅游局",
  position: "科员",
  ethnicity: "汉族",
  mobile: "13800138000",
  privacyAccepted: true,
  source: "homepage",
  deviceType: "mobile"
};

describe("parseRegistrationInput", () => {
  it("accepts a complete mainland China mobile registration", () => {
    const result = parseRegistrationInput(validInput);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.mobile).toBe("13800138000");
      expect(result.data.name).toBe("张三");
    }
  });

  it("rejects missing required fields with reader-facing messages", () => {
    const result = parseRegistrationInput({ ...validInput, name: "", privacyAccepted: false });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.name).toBe("请输入2至20个字符的姓名");
      expect(result.errors.privacyAccepted).toBe("请先阅读并同意个人信息收集说明");
    }
  });

  it("rejects invalid mobile numbers", () => {
    const result = parseRegistrationInput({ ...validInput, mobile: "12345" });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errors.mobile).toBe("请输入有效的中国大陆手机号");
    }
  });
});
```

- [ ] **Step 2: Verify validation tests fail**

Run: `pnpm test tests/domain/validation.test.ts`

Expected: FAIL because `@/domain/validation` does not exist.

- [ ] **Step 3: Implement validation and constants**

Create `src/domain/constants.ts`:

```ts
export const CLASS_CATEGORIES = ["思想教育", "专题培训", "岗位培训", "业务培训", "综合培训"] as const;
export const GENDERS = ["男", "女"] as const;
export const COMMON_ETHNICITIES = ["汉族", "蒙古族", "回族", "藏族", "维吾尔族"] as const;

export const CLASS_STATUS = {
  DRAFT: "DRAFT",
  PUBLISHED: "PUBLISHED",
  READY_TO_OPEN: "READY_TO_OPEN",
  NOTIFIED: "NOTIFIED",
  CLOSED: "CLOSED",
  ENDED: "ENDED"
} as const;

export const ENROLLMENT_STATUS = {
  FORMAL: "FORMAL",
  WAITLIST: "WAITLIST",
  CANCELED: "CANCELED"
} as const;

export const NOTIFICATION_STATUS = {
  UNSENT: "UNSENT",
  SENT: "SENT",
  FAILED: "FAILED"
} as const;

export const CLASS_STATUS_LABEL: Record<keyof typeof CLASS_STATUS, string> = {
  DRAFT: "未发布",
  PUBLISHED: "招生中",
  READY_TO_OPEN: "已达成班人数",
  NOTIFIED: "已通知开班",
  CLOSED: "报名截止",
  ENDED: "已结束"
};
```

Create `src/domain/validation.ts`:

```ts
import { z } from "zod";
import { GENDERS } from "./constants";

const mobilePattern = /^1[3-9]\d{9}$/;

const registrationSchema = z.object({
  classId: z.string().min(1, "缺少报名班次"),
  name: z.string().trim().min(2).max(20),
  gender: z.enum(GENDERS),
  organization: z.string().trim().min(2).max(100),
  position: z.string().trim().min(2).max(50),
  ethnicity: z.string().trim().min(1).max(20),
  mobile: z.string().trim().regex(mobilePattern),
  privacyAccepted: z.literal(true),
  source: z.string().trim().min(1).default("direct"),
  deviceType: z.string().trim().min(1).default("unknown")
});

export type RegistrationInput = z.infer<typeof registrationSchema>;

type ParseResult<T> =
  | { success: true; data: T }
  | { success: false; errors: Record<string, string> };

const registrationMessages: Record<string, string> = {
  classId: "缺少报名班次",
  name: "请输入2至20个字符的姓名",
  gender: "请选择性别",
  organization: "请输入2至100个字符的单位名称",
  position: "请输入2至50个字符的职务",
  ethnicity: "请输入民族",
  mobile: "请输入有效的中国大陆手机号",
  privacyAccepted: "请先阅读并同意个人信息收集说明"
};

export function parseRegistrationInput(input: unknown): ParseResult<RegistrationInput> {
  const parsed = registrationSchema.safeParse(input);
  if (parsed.success) return { success: true, data: parsed.data };

  const errors: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = String(issue.path[0]);
    errors[key] = registrationMessages[key] ?? issue.message;
  }
  return { success: false, errors };
}
```

- [ ] **Step 4: Run validation tests to green**

Run: `pnpm test tests/domain/validation.test.ts`

Expected: PASS.

- [ ] **Step 5: Write failing capacity tests**

Create `tests/domain/capacity.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { allocateEnrollmentStatus, nextClassStatus } from "@/domain/capacity";

describe("capacity rules", () => {
  it("assigns formal status while formal capacity remains", () => {
    expect(allocateEnrollmentStatus({ formalCount: 39, maxFormalCount: 40, waitlistEnabled: true })).toBe("FORMAL");
  });

  it("assigns waitlist status after formal capacity is full", () => {
    expect(allocateEnrollmentStatus({ formalCount: 40, maxFormalCount: 40, waitlistEnabled: true })).toBe("WAITLIST");
  });

  it("blocks registration after full capacity when waitlist is disabled", () => {
    expect(allocateEnrollmentStatus({ formalCount: 40, maxFormalCount: 40, waitlistEnabled: false })).toBe("FULL");
  });

  it("moves a published class to ready to open at 40 formal enrollments", () => {
    expect(nextClassStatus({ currentStatus: "PUBLISHED", formalCount: 40, minOpenCount: 40 })).toBe("READY_TO_OPEN");
  });

  it("does not downgrade a notified class", () => {
    expect(nextClassStatus({ currentStatus: "NOTIFIED", formalCount: 40, minOpenCount: 40 })).toBe("NOTIFIED");
  });
});
```

- [ ] **Step 6: Verify capacity tests fail**

Run: `pnpm test tests/domain/capacity.test.ts`

Expected: FAIL because `@/domain/capacity` does not exist.

- [ ] **Step 7: Implement capacity rules**

Create `src/domain/capacity.ts`:

```ts
import { CLASS_STATUS, ENROLLMENT_STATUS } from "./constants";

export type AllocationStatus = keyof typeof ENROLLMENT_STATUS | "FULL";

export function allocateEnrollmentStatus(input: {
  formalCount: number;
  maxFormalCount: number;
  waitlistEnabled: boolean;
}): AllocationStatus {
  if (input.formalCount < input.maxFormalCount) return "FORMAL";
  return input.waitlistEnabled ? "WAITLIST" : "FULL";
}

export function nextClassStatus(input: {
  currentStatus: keyof typeof CLASS_STATUS;
  formalCount: number;
  minOpenCount: number;
}): keyof typeof CLASS_STATUS {
  if (input.currentStatus !== "PUBLISHED") return input.currentStatus;
  if (input.formalCount >= input.minOpenCount) return "READY_TO_OPEN";
  return input.currentStatus;
}
```

- [ ] **Step 8: Run capacity tests to green**

Run: `pnpm test tests/domain/capacity.test.ts`

Expected: PASS.

- [ ] **Step 9: Write failing notification and export tests**

Create `tests/domain/notification.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildNotificationContent, selectNotificationRecipients } from "@/domain/notification";

const enrollments = [
  { id: "e1", status: "FORMAL", mobile: "13800138000" },
  { id: "e2", status: "WAITLIST", mobile: "13800138001" },
  { id: "e3", status: "CANCELED", mobile: "13800138002" }
] as const;

describe("notification rules", () => {
  it("renders the PRD SMS content", () => {
    const content = buildNotificationContent({
      className: "文旅融合高质量发展专题培训班",
      startTime: "2026-07-01 09:00",
      checkinTime: "2026-06-30 14:00",
      location: "北京",
      detailUrl: "https://example.test/notice/token",
      contactName: "招生办公室",
      contactPhone: "010-00000000"
    });

    expect(content).toContain("【文干院】");
    expect(content).toContain("文旅融合高质量发展专题培训班");
    expect(content).toContain("详情：https://example.test/notice/token");
  });

  it("selects formal recipients by default and excludes waitlist", () => {
    const selected = selectNotificationRecipients(enrollments, { includeWaitlist: false });
    expect(selected.map((item) => item.id)).toEqual(["e1"]);
  });

  it("includes waitlist recipients only when requested", () => {
    const selected = selectNotificationRecipients(enrollments, { includeWaitlist: true });
    expect(selected.map((item) => item.id)).toEqual(["e1", "e2"]);
  });
});
```

Create `tests/domain/export.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { ENROLLMENT_EXPORT_HEADERS, toEnrollmentExportRows } from "@/domain/export";

describe("enrollment export rows", () => {
  it("uses the PRD export headers", () => {
    expect(ENROLLMENT_EXPORT_HEADERS).toEqual([
      "班次名称",
      "姓名",
      "性别",
      "单位",
      "职务",
      "民族",
      "手机",
      "报名时间",
      "报名状态",
      "通知状态"
    ]);
  });

  it("maps enrollment data to readable row values", () => {
    const rows = toEnrollmentExportRows([
      {
        className: "岗位能力提升班",
        name: "李四",
        gender: "女",
        organization: "上海市文化馆",
        position: "主任",
        ethnicity: "汉族",
        mobile: "13900139000",
        createdAt: new Date("2026-06-20T01:02:03.000Z"),
        status: "FORMAL",
        notificationStatus: "UNSENT"
      }
    ]);
    expect(rows[0]["报名状态"]).toBe("正式报名");
    expect(rows[0]["通知状态"]).toBe("未通知");
    expect(rows[0]["手机"]).toBe("13900139000");
  });
});
```

- [ ] **Step 10: Verify notification and export tests fail**

Run: `pnpm test tests/domain/notification.test.ts tests/domain/export.test.ts`

Expected: FAIL because the modules do not exist.

- [ ] **Step 11: Implement notification and export rules**

Create `src/domain/notification.ts`:

```ts
type NotificationFields = {
  className: string;
  startTime: string;
  checkinTime: string;
  location: string;
  detailUrl: string;
  contactName: string;
  contactPhone: string;
};

type Recipient = {
  id: string;
  status: string;
  mobile: string;
};

export function buildNotificationContent(fields: NotificationFields) {
  return `【文干院】您报名的《${fields.className}》已达到开班人数，拟于${fields.startTime}开班。请于${fields.checkinTime}到${fields.location}报到。详情：${fields.detailUrl}。联系人：${fields.contactName}${fields.contactPhone}`;
}

export function selectNotificationRecipients<T extends Recipient>(
  enrollments: readonly T[],
  options: { includeWaitlist: boolean; selectedIds?: string[] }
) {
  const allowedStatuses = new Set(options.includeWaitlist ? ["FORMAL", "WAITLIST"] : ["FORMAL"]);
  const selectedIds = options.selectedIds ? new Set(options.selectedIds) : null;

  return enrollments.filter((enrollment) => {
    if (!allowedStatuses.has(enrollment.status)) return false;
    if (selectedIds && !selectedIds.has(enrollment.id)) return false;
    return true;
  });
}
```

Create `src/domain/export.ts`:

```ts
export const ENROLLMENT_EXPORT_HEADERS = [
  "班次名称",
  "姓名",
  "性别",
  "单位",
  "职务",
  "民族",
  "手机",
  "报名时间",
  "报名状态",
  "通知状态"
] as const;

const enrollmentStatusLabel: Record<string, string> = {
  FORMAL: "正式报名",
  WAITLIST: "候补",
  CANCELED: "已取消"
};

const notificationStatusLabel: Record<string, string> = {
  UNSENT: "未通知",
  SENT: "已通知",
  FAILED: "发送失败"
};

export type EnrollmentExportSource = {
  className: string;
  name: string;
  gender: string;
  organization: string;
  position: string;
  ethnicity: string;
  mobile: string;
  createdAt: Date;
  status: string;
  notificationStatus: string;
};

export function toEnrollmentExportRows(enrollments: EnrollmentExportSource[]) {
  return enrollments.map((enrollment) => ({
    班次名称: enrollment.className,
    姓名: enrollment.name,
    性别: enrollment.gender,
    单位: enrollment.organization,
    职务: enrollment.position,
    民族: enrollment.ethnicity,
    手机: enrollment.mobile,
    报名时间: formatDateTime(enrollment.createdAt),
    报名状态: enrollmentStatusLabel[enrollment.status] ?? enrollment.status,
    通知状态: notificationStatusLabel[enrollment.notificationStatus] ?? enrollment.notificationStatus
  }));
}

function formatDateTime(date: Date) {
  const formatter = new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false
  });
  return formatter.format(date).replace(/\//g, "-");
}
```

- [ ] **Step 12: Run all domain tests**

Run: `pnpm test tests/domain`

Expected: PASS.

- [ ] **Step 13: Commit**

```bash
git add src/domain tests/domain tests/helpers
git commit -m "feat: add registration domain rules"
```

## Task 3: Database Schema, Seed Data, and Test Database Helpers

**Files:**
- Create: `prisma/schema.prisma`
- Create: `prisma/seed.ts`
- Create: `scripts/reset-db.ts`
- Create: `src/lib/db.ts`
- Create: `src/lib/env.ts`
- Create: `tests/helpers/test-db.ts`
- Create: `tests/server/seed.test.ts`
- Modify: `package.json`

- [ ] **Step 1: Write failing seed and schema tests**

Create `tests/server/seed.test.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { resetTestDb } from "../helpers/test-db";
import { seedDatabase } from "../../prisma/seed";

let prisma: PrismaClient;

beforeEach(async () => {
  prisma = await resetTestDb();
});

afterEach(async () => {
  await prisma.$disconnect();
});

describe("seedDatabase", () => {
  it("creates 17 published training classes across five categories", async () => {
    await seedDatabase(prisma);
    const classes = await prisma.trainingClass.findMany();
    expect(classes).toHaveLength(17);
    expect(new Set(classes.map((item) => item.category))).toEqual(
      new Set(["思想教育", "专题培训", "岗位培训", "业务培训", "综合培训"])
    );
    expect(classes.every((item) => item.status === "PUBLISHED")).toBe(true);
    expect(classes.every((item) => item.minOpenCount === 40 && item.maxFormalCount === 40)).toBe(true);
  });

  it("creates an enabled super admin with a hashed password", async () => {
    await seedDatabase(prisma);
    const admin = await prisma.adminUser.findUnique({ where: { username: "admin" } });
    expect(admin?.role).toBe("SUPER_ADMIN");
    expect(admin?.passwordHash).not.toBe("ChangeMe123!");
    expect(admin?.enabled).toBe(true);
  });
});
```

Create `tests/helpers/test-db.ts`:

```ts
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { PrismaClient } from "@prisma/client";

export async function resetTestDb() {
  const dbPath = resolve(process.cwd(), "data/test.db");
  mkdirSync(dirname(dbPath), { recursive: true });
  if (existsSync(dbPath)) rmSync(dbPath);
  process.env.DATABASE_URL = `file:${dbPath}`;
  execFileSync("pnpm", ["prisma", "db", "push", "--force-reset"], {
    stdio: "pipe",
    env: process.env
  });
  return new PrismaClient();
}
```

- [ ] **Step 2: Verify database tests fail**

Run: `pnpm test tests/server/seed.test.ts`

Expected: FAIL because Prisma schema and seed code do not exist.

- [ ] **Step 3: Create Prisma schema**

Create `prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model TrainingClass {
  id                   String            @id @default(cuid())
  name                 String
  category             String
  theme                String
  targetAudience       String
  description          String
  courseDirection      String
  enrollmentStartTime  DateTime?
  enrollmentEndTime    DateTime?
  minOpenCount         Int               @default(40)
  maxFormalCount       Int               @default(40)
  waitlistEnabled      Boolean           @default(true)
  currentFormalCount   Int               @default(0)
  currentWaitlistCount Int               @default(0)
  status               String            @default("DRAFT")
  contactName          String
  contactPhone         String
  plannedStartTime     DateTime?
  checkinTime          DateTime?
  location             String?
  durationDays         Int?
  fee                  String?
  checkinNotice        String?
  attachmentUrl        String?
  createdAt            DateTime          @default(now())
  updatedAt            DateTime          @updatedAt
  enrollments          Enrollment[]
  notificationLogs     NotificationLog[]
  reminders            AdminReminder[]

  @@index([category, status])
}

model Enrollment {
  id                 String            @id @default(cuid())
  classId            String
  className          String
  name               String
  gender             String
  organization       String
  position           String
  ethnicity          String
  mobile             String
  status             String            @default("FORMAL")
  notificationStatus String            @default("UNSENT")
  source             String            @default("direct")
  deviceType         String            @default("unknown")
  ip                 String?
  noticeToken        String            @unique @default(cuid())
  createdAt          DateTime          @default(now())
  updatedAt          DateTime          @updatedAt
  trainingClass      TrainingClass     @relation(fields: [classId], references: [id], onDelete: Cascade)
  notificationLogs   NotificationLog[]

  @@unique([classId, mobile])
  @@index([classId, status, createdAt])
}

model NotificationLog {
  id           String        @id @default(cuid())
  classId      String
  enrollmentId String
  mobile       String
  content      String
  channel      String
  status       String
  failReason   String?
  sentBy       String
  sentAt       DateTime      @default(now())
  trainingClass TrainingClass @relation(fields: [classId], references: [id], onDelete: Cascade)
  enrollment   Enrollment    @relation(fields: [enrollmentId], references: [id], onDelete: Cascade)

  @@index([classId, sentAt])
}

model AdminUser {
  id           String         @id @default(cuid())
  username     String         @unique
  passwordHash String
  role         String
  displayName  String
  enabled      Boolean        @default(true)
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
  operationLogs OperationLog[]
}

model OperationLog {
  id          String     @id @default(cuid())
  adminUserId String?
  action      String
  targetType  String
  targetId    String?
  summary     String
  ip          String?
  createdAt   DateTime   @default(now())
  adminUser   AdminUser?  @relation(fields: [adminUserId], references: [id], onDelete: SetNull)
}

model AdminReminder {
  id        String        @id @default(cuid())
  classId   String
  type      String
  message   String
  readAt    DateTime?
  createdAt DateTime      @default(now())
  trainingClass TrainingClass @relation(fields: [classId], references: [id], onDelete: Cascade)
}

model VisitEvent {
  id        String   @id @default(cuid())
  path      String
  classId   String?
  source    String
  deviceType String
  ipHash    String?
  createdAt DateTime @default(now())

  @@index([path, classId, createdAt])
}
```

- [ ] **Step 4: Implement env, db, reset, and seed**

Create `src/lib/env.ts`:

```ts
export function getEnv() {
  return {
    databaseUrl: process.env.DATABASE_URL ?? "file:./data/app.db",
    appBaseUrl: process.env.APP_BASE_URL ?? "http://127.0.0.1:3000",
    sessionSecret: process.env.SESSION_SECRET ?? "development-session-secret-change-before-release",
    adminInitialUsername: process.env.ADMIN_INITIAL_USERNAME ?? "admin",
    adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD ?? "ChangeMe123!",
    schoolContactName: process.env.SCHOOL_CONTACT_NAME ?? "招生办公室",
    schoolContactPhone: process.env.SCHOOL_CONTACT_PHONE ?? "010-00000000",
    smsProvider: process.env.SMS_PROVIDER ?? "simulated"
  };
}
```

Create `src/lib/db.ts`:

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
```

Create `scripts/reset-db.ts`:

```ts
import { execFileSync } from "node:child_process";

execFileSync("pnpm", ["prisma", "db", "push", "--force-reset"], { stdio: "inherit" });
execFileSync("pnpm", ["db:seed"], { stdio: "inherit" });
```

Create `prisma/seed.ts` with exported `seedDatabase(prisma)` and direct execution:

```ts
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { getEnv } from "../src/lib/env";

const seedClasses = [
  ["思想教育", "文化和旅游行业理想信念教育培训班"],
  ["思想教育", "新时代文旅干部党性教育培训班"],
  ["思想教育", "文旅系统廉政教育与作风建设培训班"],
  ["专题培训", "文旅融合高质量发展专题培训班"],
  ["专题培训", "公共文化服务创新专题培训班"],
  ["专题培训", "文化遗产保护利用专题培训班"],
  ["专题培训", "乡村旅游与农文旅融合专题培训班"],
  ["岗位培训", "文旅行政管理岗位能力提升班"],
  ["岗位培训", "景区运营管理岗位培训班"],
  ["岗位培训", "旅游市场监管与执法实务班"],
  ["岗位培训", "文旅宣传推广岗位培训班"],
  ["业务培训", "智慧文旅与数字化应用培训班"],
  ["业务培训", "文旅项目策划与品牌建设培训班"],
  ["业务培训", "文化产业园区运营管理培训班"],
  ["业务培训", "大型活动组织与安全管理培训班"],
  ["综合培训", "文旅干部综合素养提升班"],
  ["综合培训", "青年文旅人才创新能力提升班"]
] as const;

export async function seedDatabase(prisma: PrismaClient) {
  const env = getEnv();
  for (const [category, name] of seedClasses) {
    await prisma.trainingClass.upsert({
      where: { id: nameToId(name) },
      update: {},
      create: {
        id: nameToId(name),
        name,
        category,
        theme: `${category}主题培训`,
        targetAudience: "文化和旅游行业干部、企事业单位人员、高校及研究机构相关人员",
        description: "围绕文旅行业重点工作设置课程，帮助学员提升政策理解、业务能力和实践水平。",
        courseDirection: "政策解读、案例研讨、专题授课、交流分享",
        minOpenCount: 40,
        maxFormalCount: 40,
        waitlistEnabled: true,
        status: "PUBLISHED",
        contactName: env.schoolContactName,
        contactPhone: env.schoolContactPhone
      }
    });
  }

  await prisma.adminUser.upsert({
    where: { username: env.adminInitialUsername },
    update: {},
    create: {
      username: env.adminInitialUsername,
      passwordHash: await bcrypt.hash(env.adminInitialPassword, 12),
      role: "SUPER_ADMIN",
      displayName: "超级管理员",
      enabled: true
    }
  });
}

function nameToId(name: string) {
  return `class-${Buffer.from(name).toString("hex").slice(0, 24)}`;
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedDatabase(prisma)
    .then(async () => {
      await prisma.$disconnect();
    })
    .catch(async (error) => {
      console.error(error);
      await prisma.$disconnect();
      process.exit(1);
    });
}
```

- [ ] **Step 5: Generate Prisma client and run database tests**

Run: `pnpm prisma generate`

Expected: exits `0`.

Run: `pnpm test tests/server/seed.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add prisma scripts src/lib tests/server tests/helpers package.json pnpm-lock.yaml
git commit -m "feat: add database schema and seed data"
```

## Task 4: Enrollment Service and Public Registration API

**Files:**
- Create: `src/lib/request.ts`
- Create: `src/lib/rate-limit.ts`
- Create: `src/server/enrollments.ts`
- Create: `src/server/classes.ts`
- Create: `src/server/operation-log.ts`
- Create: `src/app/api/enrollments/route.ts`
- Create: `tests/server/enrollment-service.test.ts`

- [ ] **Step 1: Write failing enrollment service tests**

Create `tests/server/enrollment-service.test.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { resetTestDb } from "../helpers/test-db";
import { seedDatabase } from "../../prisma/seed";
import { registerForClass } from "@/server/enrollments";

let prisma: PrismaClient;
let classId: string;

beforeEach(async () => {
  prisma = await resetTestDb();
  await seedDatabase(prisma);
  classId = (await prisma.trainingClass.findFirstOrThrow()).id;
});

afterEach(async () => {
  await prisma.$disconnect();
});

function input(mobile: string) {
  return {
    classId,
    name: "王五",
    gender: "男",
    organization: "浙江省文化和旅游厅",
    position: "干部",
    ethnicity: "汉族",
    mobile,
    privacyAccepted: true,
    source: "test",
    deviceType: "desktop",
    ip: "127.0.0.1"
  };
}

describe("registerForClass", () => {
  it("creates a formal enrollment and updates class counts", async () => {
    const result = await registerForClass(prisma, input("13800138000"));
    expect(result.status).toBe("FORMAL");
    const updated = await prisma.trainingClass.findUniqueOrThrow({ where: { id: classId } });
    expect(updated.currentFormalCount).toBe(1);
    expect(updated.currentWaitlistCount).toBe(0);
  });

  it("rejects duplicate mobile registration in the same class", async () => {
    await registerForClass(prisma, input("13800138000"));
    await expect(registerForClass(prisma, input("13800138000"))).rejects.toThrow("您已报名该班次，请勿重复提交。");
  });

  it("marks the class ready to open when the 40th formal enrollment is created", async () => {
    for (let index = 0; index < 40; index += 1) {
      await registerForClass(prisma, input(`13800138${String(index).padStart(3, "0")}`));
    }
    const updated = await prisma.trainingClass.findUniqueOrThrow({ where: { id: classId } });
    expect(updated.currentFormalCount).toBe(40);
    expect(updated.status).toBe("READY_TO_OPEN");
    const reminder = await prisma.adminReminder.findFirst({ where: { classId } });
    expect(reminder?.message).toContain("已达到成班人数");
  });

  it("puts the 41st valid registration on the waitlist", async () => {
    for (let index = 0; index < 41; index += 1) {
      await registerForClass(prisma, input(`13900139${String(index).padStart(3, "0")}`));
    }
    const waitlist = await prisma.enrollment.findFirstOrThrow({ where: { classId, mobile: "13900139040" } });
    expect(waitlist.status).toBe("WAITLIST");
  });
});
```

- [ ] **Step 2: Verify enrollment tests fail**

Run: `pnpm test tests/server/enrollment-service.test.ts`

Expected: FAIL because `@/server/enrollments` does not exist.

- [ ] **Step 3: Implement class queries and enrollment service**

Create `src/server/classes.ts`:

```ts
import type { PrismaClient } from "@prisma/client";

export function listPublishedClasses(prisma: PrismaClient, filters: { category?: string; keyword?: string }) {
  return prisma.trainingClass.findMany({
    where: {
      status: { in: ["PUBLISHED", "READY_TO_OPEN", "NOTIFIED"] },
      ...(filters.category ? { category: filters.category } : {}),
      ...(filters.keyword
        ? {
            OR: [
              { name: { contains: filters.keyword } },
              { theme: { contains: filters.keyword } },
              { targetAudience: { contains: filters.keyword } }
            ]
          }
        : {})
    },
    orderBy: [{ category: "asc" }, { createdAt: "asc" }]
  });
}

export function getPublicClass(prisma: PrismaClient, id: string) {
  return prisma.trainingClass.findFirst({
    where: {
      id,
      status: { in: ["PUBLISHED", "READY_TO_OPEN", "NOTIFIED", "CLOSED"] }
    }
  });
}
```

Create `src/server/enrollments.ts`:

```ts
import type { PrismaClient } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { allocateEnrollmentStatus, nextClassStatus } from "@/domain/capacity";
import { parseRegistrationInput } from "@/domain/validation";

type RegistrationPayload = Record<string, unknown> & { ip?: string };

export async function registerForClass(prisma: PrismaClient, payload: RegistrationPayload) {
  const parsed = parseRegistrationInput(payload);
  if (!parsed.success) {
    const error = new Error("报名信息校验失败");
    error.name = "ValidationError";
    throw Object.assign(error, { errors: parsed.errors });
  }

  return prisma.$transaction(async (tx) => {
    const trainingClass = await tx.trainingClass.findUnique({ where: { id: parsed.data.classId } });
    if (!trainingClass || !["PUBLISHED", "READY_TO_OPEN"].includes(trainingClass.status)) {
      throw new Error("该班次当前不可报名");
    }

    const formalCount = await tx.enrollment.count({ where: { classId: trainingClass.id, status: "FORMAL" } });
    const waitlistCount = await tx.enrollment.count({ where: { classId: trainingClass.id, status: "WAITLIST" } });
    const allocation = allocateEnrollmentStatus({
      formalCount,
      maxFormalCount: trainingClass.maxFormalCount,
      waitlistEnabled: trainingClass.waitlistEnabled
    });

    if (allocation === "FULL") {
      throw new Error("该班次名额已满，暂不接受新的报名。");
    }

    try {
      const enrollment = await tx.enrollment.create({
        data: {
          classId: trainingClass.id,
          className: trainingClass.name,
          name: parsed.data.name,
          gender: parsed.data.gender,
          organization: parsed.data.organization,
          position: parsed.data.position,
          ethnicity: parsed.data.ethnicity,
          mobile: parsed.data.mobile,
          status: allocation,
          notificationStatus: "UNSENT",
          source: parsed.data.source,
          deviceType: parsed.data.deviceType,
          ip: payload.ip
        }
      });

      const nextFormalCount = formalCount + (allocation === "FORMAL" ? 1 : 0);
      const nextWaitlistCount = waitlistCount + (allocation === "WAITLIST" ? 1 : 0);
      const updatedStatus = nextClassStatus({
        currentStatus: trainingClass.status as "PUBLISHED" | "READY_TO_OPEN" | "NOTIFIED" | "DRAFT" | "CLOSED" | "ENDED",
        formalCount: nextFormalCount,
        minOpenCount: trainingClass.minOpenCount
      });

      await tx.trainingClass.update({
        where: { id: trainingClass.id },
        data: {
          currentFormalCount: nextFormalCount,
          currentWaitlistCount: nextWaitlistCount,
          status: updatedStatus
        }
      });

      if (trainingClass.status !== "READY_TO_OPEN" && updatedStatus === "READY_TO_OPEN") {
        await tx.adminReminder.create({
          data: {
            classId: trainingClass.id,
            type: "CLASS_READY_TO_OPEN",
            message: `《${trainingClass.name}》已达到成班人数，请确认开班信息并发送通知。`
          }
        });
      }

      return enrollment;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new Error("您已报名该班次，请勿重复提交。");
      }
      throw error;
    }
  });
}
```

- [ ] **Step 4: Add request helpers and public API**

Create `src/lib/request.ts`:

```ts
import type { NextRequest } from "next/server";

export function getClientIp(request: NextRequest) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "127.0.0.1";
}

export function getDeviceType(userAgent: string | null) {
  const value = userAgent ?? "";
  if (/Mobile|Android|iPhone|iPad/i.test(value)) return "mobile";
  return "desktop";
}
```

Create `src/lib/rate-limit.ts`:

```ts
const hits = new Map<string, number[]>();

export function assertRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (recent.length >= limit) {
    throw new Error("提交过于频繁，请过一会儿再试。");
  }
  recent.push(now);
  hits.set(key, recent);
}
```

Create `src/app/api/enrollments/route.ts`:

```ts
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getClientIp, getDeviceType } from "@/lib/request";
import { assertRateLimit } from "@/lib/rate-limit";
import { registerForClass } from "@/server/enrollments";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const ip = getClientIp(request);
    assertRateLimit(`enroll:${ip}`, 10, 60_000);
    const enrollment = await registerForClass(prisma, {
      ...body,
      deviceType: body.deviceType ?? getDeviceType(request.headers.get("user-agent")),
      ip
    });
    return NextResponse.json({ id: enrollment.id, status: enrollment.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "报名提交失败";
    const errors = typeof error === "object" && error && "errors" in error ? (error as { errors: unknown }).errors : undefined;
    return NextResponse.json({ message, errors }, { status: 400 });
  }
}
```

- [ ] **Step 5: Run enrollment tests to green**

Run: `pnpm test tests/server/enrollment-service.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/server src/lib src/app/api/enrollments tests/server
git commit -m "feat: add enrollment service and registration api"
```

## Task 5: Public Frontend Pages

**Files:**
- Modify: `src/app/page.tsx`
- Create: `src/app/classes/[id]/page.tsx`
- Create: `src/app/classes/[id]/register/page.tsx`
- Create: `src/app/enrollments/[id]/success/page.tsx`
- Create: `src/app/enrollments/[id]/waitlist/page.tsx`
- Create: `src/app/notice/[token]/page.tsx`
- Create: `src/components/public/class-card.tsx`
- Create: `src/components/public/filter-bar.tsx`
- Create: `src/components/public/progress-bar.tsx`
- Create: `src/components/public/registration-form.tsx`
- Create: `src/components/public/page-shell.tsx`
- Create: `tests/e2e/public-registration.spec.ts`

- [ ] **Step 1: Write failing public E2E tests**

Create `tests/e2e/public-registration.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test.describe("public registration", () => {
  test("user can browse classes, register, and see success", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "2026年度自主策划培训班次报名" })).toBeVisible();
    await page.getByPlaceholder("搜索班次名称或关键词").fill("文旅融合");
    await page.getByRole("link", { name: /查看详情/ }).first().click();
    await expect(page.getByRole("heading", { name: /文旅融合/ })).toBeVisible();
    await page.getByRole("link", { name: "立即报名" }).click();
    await page.getByLabel("姓名").fill("赵六");
    await page.getByLabel("性别").selectOption("男");
    await page.getByLabel("单位").fill("江苏省文化馆");
    await page.getByLabel("职务").fill("馆员");
    await page.getByLabel("民族").fill("汉族");
    await page.getByLabel("手机").fill("13600136000");
    await page.getByLabel(/我已阅读并同意/).check();
    await page.getByRole("button", { name: "提交报名" }).click();
    await expect(page.getByText("报名信息已提交成功。")).toBeVisible();
  });

  test("form shows required-field and mobile validation errors", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /立即报名/ }).first().click();
    await page.getByRole("button", { name: "提交报名" }).click();
    await expect(page.getByText("请输入2至20个字符的姓名")).toBeVisible();
    await page.getByLabel("手机").fill("12345");
    await page.getByRole("button", { name: "提交报名" }).click();
    await expect(page.getByText("请输入有效的中国大陆手机号")).toBeVisible();
  });

  test("duplicate registration is blocked", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /立即报名/ }).first().click();
    await page.getByLabel("姓名").fill("钱七");
    await page.getByLabel("性别").selectOption("女");
    await page.getByLabel("单位").fill("湖北省文旅厅");
    await page.getByLabel("职务").fill("主任");
    await page.getByLabel("民族").fill("汉族");
    await page.getByLabel("手机").fill("13700137000");
    await page.getByLabel(/我已阅读并同意/).check();
    await page.getByRole("button", { name: "提交报名" }).click();
    await expect(page.getByText("报名信息已提交成功。")).toBeVisible();
    await page.goBack();
    await page.getByRole("button", { name: "提交报名" }).click();
    await expect(page.getByText("您已报名该班次，请勿重复提交。")).toBeVisible();
  });
});
```

- [ ] **Step 2: Verify public E2E tests fail**

Run: `pnpm e2e tests/e2e/public-registration.spec.ts --project=desktop-chrome`

Expected: FAIL because the full public UI is not implemented.

- [ ] **Step 3: Implement public components and pages**

Use the service functions from Task 4. Required UI behavior:

- `src/app/page.tsx` reads `category` and `q` search params, calls `listPublishedClasses`, renders the PRD banner, notice summary, filters, search input, and cards.
- `class-card.tsx` renders class name, category, theme, audience, formal count, waitlist count, status label, progress bar, "查看详情", and "立即报名".
- `src/app/classes/[id]/page.tsx` calls `getPublicClass`, renders detail fields and disables registration links for closed/ended/draft classes.
- `registration-form.tsx` is a client component with labeled fields, common ethnicity suggestions, privacy checkbox, client-side validation via `parseRegistrationInput`, POST to `/api/enrollments`, and redirect to `/enrollments/[id]/success` or `/waitlist`.
- Success and waitlist pages query the enrollment and class by ID and display the exact PRD-facing messages.
- `notice/[token]/page.tsx` queries an enrollment by notice token and displays the class name, planned time, check-in time, location, contact, and check-in notice when present.

Core client submit logic for `registration-form.tsx`:

```tsx
const parsed = parseRegistrationInput({ ...form, classId, privacyAccepted });
if (!parsed.success) {
  setErrors(parsed.errors);
  return;
}
const response = await fetch("/api/enrollments", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(parsed.data)
});
const result = await response.json();
if (!response.ok) {
  setErrors(result.errors ?? { form: result.message });
  return;
}
router.push(`/enrollments/${result.id}/${result.status === "WAITLIST" ? "waitlist" : "success"}`);
```

- [ ] **Step 4: Run public E2E tests to green**

Run: `pnpm db:reset`

Expected: exits `0` and seeds 17 classes.

Run: `pnpm e2e tests/e2e/public-registration.spec.ts --project=desktop-chrome`

Expected: PASS.

Run: `pnpm e2e tests/e2e/public-registration.spec.ts --project=mobile-chrome`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/app src/components tests/e2e
git commit -m "feat: add public class browsing and registration"
```

## Task 6: Admin Authentication and Protected Shell

**Files:**
- Create: `src/lib/auth.ts`
- Create: `src/server/admin-users.ts`
- Create: `src/app/api/admin/login/route.ts`
- Create: `src/app/api/admin/logout/route.ts`
- Create: `src/app/admin/login/page.tsx`
- Create: `src/app/admin/layout.tsx`
- Create: `src/components/admin/admin-shell.tsx`
- Create: `tests/server/auth.test.ts`
- Create: `tests/e2e/admin-auth.spec.ts`

- [ ] **Step 1: Write failing auth tests**

Create `tests/server/auth.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { createSessionToken, hashPassword, readSessionToken, verifyPassword } from "@/lib/auth";

describe("admin auth helpers", () => {
  it("hashes and verifies passwords", async () => {
    const hash = await hashPassword("ChangeMe123!");
    expect(hash).not.toBe("ChangeMe123!");
    await expect(verifyPassword("ChangeMe123!", hash)).resolves.toBe(true);
    await expect(verifyPassword("WrongPassword", hash)).resolves.toBe(false);
  });

  it("signs and reads a session token", async () => {
    const token = await createSessionToken({ userId: "u1", role: "SUPER_ADMIN" });
    const session = await readSessionToken(token);
    expect(session.userId).toBe("u1");
    expect(session.role).toBe("SUPER_ADMIN");
  });
});
```

Create `tests/e2e/admin-auth.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test("admin can log in and see the dashboard shell", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("账号").fill("admin");
  await page.getByLabel("密码").fill("ChangeMe123!");
  await page.getByRole("button", { name: "登录" }).click();
  await expect(page.getByRole("heading", { name: "数据看板" })).toBeVisible();
});
```

- [ ] **Step 2: Verify auth tests fail**

Run: `pnpm test tests/server/auth.test.ts`

Expected: FAIL because `@/lib/auth` does not exist.

Run: `pnpm e2e tests/e2e/admin-auth.spec.ts --project=desktop-chrome`

Expected: FAIL because login UI is not implemented.

- [ ] **Step 3: Implement auth helpers**

Create `src/lib/auth.ts`:

```ts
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
  const token = cookies().get(cookieName)?.value;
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
```

- [ ] **Step 4: Implement login API, logout API, and admin shell**

Required behavior:

- Login accepts username/password, returns unified error "账号或密码错误".
- Disabled users cannot log in.
- Successful login sets `wgxy_admin_session` as httpOnly cookie.
- `/admin/layout.tsx` redirects unauthenticated users to `/admin/login`.
- Admin shell includes navigation for dashboard, classes, QR codes, notifications, users, logs, and logout.

Core login handler:

```ts
const admin = await prisma.adminUser.findUnique({ where: { username } });
if (!admin || !admin.enabled || !(await verifyPassword(password, admin.passwordHash))) {
  return NextResponse.json({ message: "账号或密码错误" }, { status: 401 });
}
const token = await createSessionToken({ userId: admin.id, role: admin.role });
response.cookies.set(sessionCookieName(), token, {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/"
});
```

- [ ] **Step 5: Run auth tests to green**

Run: `pnpm test tests/server/auth.test.ts`

Expected: PASS.

Run: `pnpm db:reset`

Expected: seeded admin exists.

Run: `pnpm e2e tests/e2e/admin-auth.spec.ts --project=desktop-chrome`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/lib/auth.ts src/server/admin-users.ts src/app/api/admin src/app/admin src/components/admin tests/server/auth.test.ts tests/e2e/admin-auth.spec.ts
git commit -m "feat: add admin authentication"
```

## Task 7: Admin Dashboard, Class Management, and Enrollment Management

**Files:**
- Create: `src/server/analytics.ts`
- Modify: `src/server/classes.ts`
- Modify: `src/server/enrollments.ts`
- Create: `src/app/api/admin/classes/route.ts`
- Create: `src/app/api/admin/classes/[id]/route.ts`
- Create: `src/app/api/admin/enrollments/[id]/route.ts`
- Create: `src/app/admin/page.tsx`
- Create: `src/app/admin/classes/page.tsx`
- Create: `src/app/admin/classes/new/page.tsx`
- Create: `src/app/admin/classes/[id]/edit/page.tsx`
- Create: `src/app/admin/classes/[id]/enrollments/page.tsx`
- Create: `src/app/admin/enrollments/[id]/page.tsx`
- Create: `src/components/admin/class-form.tsx`
- Create: `src/components/admin/data-table.tsx`
- Create: `tests/server/admin-management.test.ts`
- Create: `tests/e2e/admin-management.spec.ts`

- [ ] **Step 1: Write failing admin management tests**

Create `tests/server/admin-management.test.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { resetTestDb } from "../helpers/test-db";
import { seedDatabase } from "../../prisma/seed";
import { createTrainingClass, updateEnrollmentStatus } from "@/server/classes";

let prisma: PrismaClient;

beforeEach(async () => {
  prisma = await resetTestDb();
  await seedDatabase(prisma);
});

afterEach(async () => {
  await prisma.$disconnect();
});

describe("admin management services", () => {
  it("creates a draft class with default capacity fields", async () => {
    const created = await createTrainingClass(prisma, {
      name: "测试培训班",
      category: "专题培训",
      theme: "测试主题",
      targetAudience: "测试对象",
      description: "测试简介",
      courseDirection: "测试课程方向",
      contactName: "招生办公室",
      contactPhone: "010-00000000",
      status: "DRAFT"
    });
    expect(created.minOpenCount).toBe(40);
    expect(created.maxFormalCount).toBe(40);
    expect(created.waitlistEnabled).toBe(true);
  });

  it("can cancel an enrollment and refresh counts", async () => {
    const trainingClass = await prisma.trainingClass.findFirstOrThrow();
    const enrollment = await prisma.enrollment.create({
      data: {
        classId: trainingClass.id,
        className: trainingClass.name,
        name: "孙八",
        gender: "男",
        organization: "测试单位",
        position: "测试职务",
        ethnicity: "汉族",
        mobile: "13500135000",
        status: "FORMAL"
      }
    });
    await prisma.trainingClass.update({ where: { id: trainingClass.id }, data: { currentFormalCount: 1 } });
    await updateEnrollmentStatus(prisma, enrollment.id, "CANCELED");
    const updatedClass = await prisma.trainingClass.findUniqueOrThrow({ where: { id: trainingClass.id } });
    expect(updatedClass.currentFormalCount).toBe(0);
    expect((await prisma.enrollment.findUniqueOrThrow({ where: { id: enrollment.id } })).status).toBe("CANCELED");
  });
});
```

Create `tests/e2e/admin-management.spec.ts`:

```ts
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("账号").fill("admin");
  await page.getByLabel("密码").fill("ChangeMe123!");
  await page.getByRole("button", { name: "登录" }).click();
});

test("admin can create, edit, publish, and inspect a class", async ({ page }) => {
  await page.getByRole("link", { name: "班次管理" }).click();
  await page.getByRole("link", { name: "新建班次" }).click();
  await page.getByLabel("班次名称").fill("测试发布班次");
  await page.getByLabel("培训类型").selectOption("专题培训");
  await page.getByLabel("培训主题").fill("测试主题");
  await page.getByLabel("培训对象").fill("测试对象");
  await page.getByLabel("班次简介").fill("测试简介");
  await page.getByLabel("课程方向").fill("测试课程方向");
  await page.getByLabel("联系人").fill("招生办公室");
  await page.getByLabel("联系电话").fill("010-00000000");
  await page.getByLabel("班次状态").selectOption("PUBLISHED");
  await page.getByRole("button", { name: "保存班次" }).click();
  await expect(page.getByText("测试发布班次")).toBeVisible();
  await page.getByRole("link", { name: /编辑/ }).first().click();
  await page.getByLabel("培训主题").fill("更新后的主题");
  await page.getByRole("button", { name: "保存班次" }).click();
  await expect(page.getByText("更新后的主题")).toBeVisible();
});
```

- [ ] **Step 2: Verify admin management tests fail**

Run: `pnpm test tests/server/admin-management.test.ts`

Expected: FAIL because management services do not exist.

Run: `pnpm e2e tests/e2e/admin-management.spec.ts --project=desktop-chrome`

Expected: FAIL because admin management pages do not exist.

- [ ] **Step 3: Implement admin services**

Implement in `src/server/classes.ts`:

- `createTrainingClass(prisma, input)` with defaults `minOpenCount=40`, `maxFormalCount=40`, `waitlistEnabled=true`.
- `updateTrainingClass(prisma, id, input)` with status and advanced fields.
- `listAdminClasses(prisma, filters)` with category/status/keyword filters.
- `refreshClassCounts(prisma, classId)` recounts formal and waitlist enrollments and updates class status.
- `updateEnrollmentStatus(prisma, enrollmentId, status)` updates enrollment and calls `refreshClassCounts`.

Implement in `src/server/analytics.ts`:

- `getDashboardMetrics(prisma)` returns published class count, total enrollment count, ready class count, active class count, waitlist count, and today's new enrollments.
- `getClassProgressRows(prisma)` returns rows for dashboard progress table.

Implement in `src/server/operation-log.ts`:

- `writeOperationLog(prisma, { adminUserId, action, targetType, targetId, summary, ip })`.

- [ ] **Step 4: Implement admin pages and APIs**

Required UI behavior:

- Dashboard renders the six metrics and class progress table.
- Class list supports keyword/category/status filters.
- Class form includes all basic fields from the spec and optional advanced fields.
- Enrollment list supports class/status/notification/unit/name/mobile filters.
- Enrollment detail supports editing basic information.
- Operations include cancel, convert to waitlist, convert to formal, and single notification link.

Required API behavior:

- Admin API rejects unauthenticated requests with `401`.
- Mutations write operation logs.
- Enrollment status changes recalculate counts.

- [ ] **Step 5: Run admin management tests to green**

Run: `pnpm test tests/server/admin-management.test.ts`

Expected: PASS.

Run: `pnpm e2e tests/e2e/admin-management.spec.ts --project=desktop-chrome`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/server src/app/api/admin src/app/admin src/components/admin tests/server/admin-management.test.ts tests/e2e/admin-management.spec.ts
git commit -m "feat: add admin dashboard and class management"
```

## Task 8: Excel Export, Notifications, QR Codes, and Analytics Tracking

**Files:**
- Modify: `src/domain/export.ts`
- Modify: `src/domain/notification.ts`
- Create: `src/lib/qrcode.ts`
- Create: `src/server/sms.ts`
- Create: `src/server/notifications.ts`
- Modify: `src/server/analytics.ts`
- Create: `src/app/api/admin/classes/[id]/export/route.ts`
- Create: `src/app/api/admin/classes/[id]/notify/route.ts`
- Create: `src/app/api/admin/qrcode/route.ts`
- Create: `src/app/admin/classes/[id]/notification/page.tsx`
- Create: `src/app/admin/notifications/page.tsx`
- Create: `src/app/admin/qrcodes/page.tsx`
- Create: `src/app/admin/logs/page.tsx`
- Create: `tests/helpers/assert-excel.ts`
- Create: `tests/server/export-notification-qrcode.test.ts`
- Create: `tests/e2e/admin-notification-export.spec.ts`

- [ ] **Step 1: Write failing export, notification, and QR tests**

Create `tests/helpers/assert-excel.ts`:

```ts
import * as XLSX from "xlsx";

export function readFirstSheetRows(buffer: Buffer) {
  const workbook = XLSX.read(buffer);
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
}
```

Create `tests/server/export-notification-qrcode.test.ts`:

```ts
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PrismaClient } from "@prisma/client";
import { resetTestDb } from "../helpers/test-db";
import { seedDatabase } from "../../prisma/seed";
import { buildEnrollmentWorkbook } from "@/server/enrollments";
import { sendClassNotification } from "@/server/notifications";
import { makeQrCodeDataUrl } from "@/lib/qrcode";
import { readFirstSheetRows } from "../helpers/assert-excel";

let prisma: PrismaClient;
let classId: string;

beforeEach(async () => {
  prisma = await resetTestDb();
  await seedDatabase(prisma);
  const trainingClass = await prisma.trainingClass.findFirstOrThrow();
  classId = trainingClass.id;
  await prisma.trainingClass.update({ where: { id: classId }, data: { status: "READY_TO_OPEN", currentFormalCount: 1 } });
  await prisma.enrollment.create({
    data: {
      classId,
      className: trainingClass.name,
      name: "周九",
      gender: "女",
      organization: "测试单位",
      position: "测试职务",
      ethnicity: "汉族",
      mobile: "13400134000",
      status: "FORMAL"
    }
  });
});

afterEach(async () => {
  await prisma.$disconnect();
});

describe("exports, notifications, and QR codes", () => {
  it("exports enrollment rows with PRD fields", async () => {
    const buffer = await buildEnrollmentWorkbook(prisma, classId);
    const rows = readFirstSheetRows(buffer);
    expect(rows[0]["班次名称"]).toBeTruthy();
    expect(rows[0]["姓名"]).toBe("周九");
    expect(rows[0]["通知状态"]).toBe("未通知");
  });

  it("sends simulated SMS and records notification logs", async () => {
    const result = await sendClassNotification(prisma, {
      classId,
      sentBy: "admin",
      includeWaitlist: false,
      selectedEnrollmentIds: [],
      startTime: "2026-07-01 09:00",
      checkinTime: "2026-06-30 14:00",
      location: "北京",
      contactName: "招生办公室",
      contactPhone: "010-00000000",
      note: "请携带身份证。"
    });
    expect(result.sent).toBe(1);
    const log = await prisma.notificationLog.findFirstOrThrow({ where: { classId } });
    expect(log.channel).toBe("SIMULATED_SMS");
    expect(log.status).toBe("SENT");
    expect((await prisma.trainingClass.findUniqueOrThrow({ where: { id: classId } })).status).toBe("NOTIFIED");
  });

  it("generates png data urls for QR codes", async () => {
    const dataUrl = await makeQrCodeDataUrl("https://example.test/classes/abc");
    expect(dataUrl).toMatch(/^data:image\/png;base64,/);
  });
});
```

- [ ] **Step 2: Verify tests fail**

Run: `pnpm test tests/server/export-notification-qrcode.test.ts`

Expected: FAIL because export, notification service, and QR helpers are incomplete.

- [ ] **Step 3: Implement Excel export**

Implement `buildEnrollmentWorkbook(prisma, classId)` in `src/server/enrollments.ts`:

```ts
import * as XLSX from "xlsx";
import { toEnrollmentExportRows } from "@/domain/export";

export async function buildEnrollmentWorkbook(prisma: PrismaClient, classId: string) {
  const enrollments = await prisma.enrollment.findMany({
    where: { classId },
    orderBy: { createdAt: "asc" }
  });
  const rows = toEnrollmentExportRows(enrollments);
  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, sheet, "报名名单");
  return Buffer.from(XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }));
}
```

Create export route returning:

- `Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`
- `Content-Disposition: attachment; filename="enrollments.xlsx"`

- [ ] **Step 4: Implement SMS adapter and notification service**

Create `src/server/sms.ts`:

```ts
export type SmsResult = { ok: true; channel: string } | { ok: false; channel: string; failReason: string };

export async function sendSms(input: { mobile: string; content: string }): Promise<SmsResult> {
  if ((process.env.SMS_PROVIDER ?? "simulated") === "simulated") {
    return { ok: true, channel: "SIMULATED_SMS" };
  }
  return {
    ok: false,
    channel: process.env.SMS_PROVIDER ?? "UNKNOWN_SMS",
    failReason: "真实短信供应商尚未配置完整凭证"
  };
}
```

Create `src/server/notifications.ts`:

```ts
import type { PrismaClient } from "@prisma/client";
import { buildNotificationContent, selectNotificationRecipients } from "@/domain/notification";
import { getEnv } from "@/lib/env";
import { sendSms } from "./sms";

export async function sendClassNotification(prisma: PrismaClient, input: {
  classId: string;
  sentBy: string;
  includeWaitlist: boolean;
  selectedEnrollmentIds: string[];
  startTime: string;
  checkinTime: string;
  location: string;
  contactName: string;
  contactPhone: string;
  note: string;
}) {
  const trainingClass = await prisma.trainingClass.findUniqueOrThrow({ where: { id: input.classId } });
  if (trainingClass.status !== "READY_TO_OPEN" && trainingClass.status !== "NOTIFIED") {
    throw new Error("班次尚未达到开班通知条件");
  }
  const enrollments = await prisma.enrollment.findMany({
    where: { classId: input.classId, status: { in: input.includeWaitlist ? ["FORMAL", "WAITLIST"] : ["FORMAL"] } },
    orderBy: { createdAt: "asc" }
  });
  const recipients = selectNotificationRecipients(enrollments, {
    includeWaitlist: input.includeWaitlist,
    selectedIds: input.selectedEnrollmentIds.length > 0 ? input.selectedEnrollmentIds : undefined
  });
  const env = getEnv();
  let sent = 0;
  let failed = 0;
  for (const enrollment of recipients) {
    const detailUrl = `${env.appBaseUrl}/notice/${enrollment.noticeToken}`;
    const content = buildNotificationContent({
      className: trainingClass.name,
      startTime: input.startTime,
      checkinTime: input.checkinTime,
      location: input.location,
      detailUrl,
      contactName: input.contactName,
      contactPhone: input.contactPhone
    });
    const result = await sendSms({ mobile: enrollment.mobile, content });
    const status = result.ok ? "SENT" : "FAILED";
    await prisma.notificationLog.create({
      data: {
        classId: input.classId,
        enrollmentId: enrollment.id,
        mobile: enrollment.mobile,
        content,
        channel: result.channel,
        status,
        failReason: result.ok ? null : result.failReason,
        sentBy: input.sentBy
      }
    });
    await prisma.enrollment.update({ where: { id: enrollment.id }, data: { notificationStatus: status } });
    if (result.ok) sent += 1;
    else failed += 1;
  }
  if (sent > 0) {
    await prisma.trainingClass.update({ where: { id: input.classId }, data: { status: "NOTIFIED" } });
  }
  return { sent, failed };
}
```

- [ ] **Step 5: Implement QR code helper and admin pages**

Create `src/lib/qrcode.ts`:

```ts
import QRCode from "qrcode";

export function makeQrCodeDataUrl(url: string) {
  return QRCode.toDataURL(url, { errorCorrectionLevel: "M", margin: 1, width: 320 });
}
```

Admin pages must:

- Render total entry QR code and class detail/register QR codes.
- Provide PNG download links from data URLs.
- Render notification editor with required fields and a confirmation checkbox.
- Render notification logs table with sent time, sender, mobile, status, channel, and failure reason.
- Render operation logs table.

- [ ] **Step 6: Run tests to green**

Run: `pnpm test tests/server/export-notification-qrcode.test.ts`

Expected: PASS.

Create `tests/e2e/admin-notification-export.spec.ts` with login, class enrollments page export link, notification send form, and logs assertion. Run:

`pnpm e2e tests/e2e/admin-notification-export.spec.ts --project=desktop-chrome`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add src/domain src/lib src/server src/app/api/admin src/app/admin tests/helpers tests/server tests/e2e
git commit -m "feat: add exports notifications and qr codes"
```

## Task 9: Release Packaging, Documentation, and Full Verification

**Files:**
- Create: `Dockerfile`
- Create: `docker-compose.yml`
- Create: `scripts/smoke.ts`
- Create: `README.md`
- Modify: `.env.example`
- Modify: `.gitignore`

- [ ] **Step 1: Write failing smoke script expectations**

Create `scripts/smoke.ts`:

```ts
const baseUrl = process.env.APP_BASE_URL ?? "http://127.0.0.1:3000";

async function assertOk(path: string) {
  const response = await fetch(`${baseUrl}${path}`);
  if (!response.ok) {
    throw new Error(`${path} returned ${response.status}`);
  }
}

await assertOk("/");
await assertOk("/admin/login");
console.log("Smoke checks passed");
```

Run: `pnpm smoke`

Expected: FAIL when the app is not running, proving the script catches an unavailable release.

- [ ] **Step 2: Create Docker assets**

Create `Dockerfile`:

```dockerfile
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile

FROM node:22-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN corepack enable && pnpm build

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN addgroup -S nextjs && adduser -S nextjs -G nextjs
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/scripts ./scripts
RUN mkdir -p /app/data && chown -R nextjs:nextjs /app
USER nextjs
EXPOSE 3000
CMD ["sh", "-c", "pnpm prisma db push && pnpm db:seed && pnpm start"]
```

Create `docker-compose.yml`:

```yaml
services:
  app:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - .env
    volumes:
      - ./data:/app/data
```

- [ ] **Step 3: Write README**

Create `README.md` with:

- Project overview.
- Local setup: copy `.env.example` to `.env`, install dependencies, reset DB, dev server.
- Default admin login from `.env.example`.
- Test commands: lint, unit, e2e, build.
- Docker release commands: `docker compose up --build`.
- SMS mode explanation: simulated mode records send results; real provider requires credentials.
- Acceptance checklist mapped to the PRD.

- [ ] **Step 4: Run full verification**

Run:

```bash
pnpm lint
pnpm test
pnpm db:reset
pnpm e2e
pnpm build
```

Expected: every command exits `0`.

- [ ] **Step 5: Run production smoke test**

Start production locally:

```bash
pnpm start
```

In a second terminal:

```bash
pnpm smoke
```

Expected: `Smoke checks passed`.

Stop the production server.

- [ ] **Step 6: Run Docker verification**

Run:

```bash
docker compose up --build
```

Expected: container starts, applies Prisma schema, seeds data, and serves on `http://127.0.0.1:3000`.

In a second terminal:

```bash
$env:APP_BASE_URL="http://127.0.0.1:3000"; pnpm smoke
```

Expected: `Smoke checks passed`.

Stop Docker:

```bash
docker compose down
```

- [ ] **Step 7: Commit**

```bash
git add Dockerfile docker-compose.yml scripts README.md .env.example .gitignore
git commit -m "chore: add release packaging and verification docs"
```

## Plan Self-Review

Spec coverage:

- Public mobile/PC registration pages: Task 5.
- Class list, detail, registration form, success, waitlist, notice detail: Task 5.
- Required field validation, mobile validation, privacy consent: Task 2 and Task 5.
- Duplicate mobile in same class: Task 4.
- 40-person ready-to-open status and reminders: Task 4.
- Admin login and protected backend: Task 6.
- Dashboard, class management, enrollment management: Task 7.
- Excel export: Task 8.
- SMS notification editing, sending, and logs: Task 8.
- QR code generation: Task 8.
- Admin operation logs and analytics: Task 7 and Task 8.
- Docker release and smoke verification: Task 9.

Placeholder scan:

- No undefined deferred-work markers or postponed implementation tasks remain.
- Real SMS provider credentials are intentionally outside the MVP and represented by a simulated adapter plus documented environment variables.

Type consistency:

- Class statuses use `DRAFT`, `PUBLISHED`, `READY_TO_OPEN`, `NOTIFIED`, `CLOSED`, `ENDED`.
- Enrollment statuses use `FORMAL`, `WAITLIST`, `CANCELED`.
- Notification statuses use `UNSENT`, `SENT`, `FAILED`.
- Service names used by tests match the implementation tasks: `registerForClass`, `createTrainingClass`, `updateEnrollmentStatus`, `buildEnrollmentWorkbook`, `sendClassNotification`, `makeQrCodeDataUrl`.
