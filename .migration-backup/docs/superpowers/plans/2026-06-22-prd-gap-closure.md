# PRD Gap Closure Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Close remaining phase-one/P1 gaps from the original PRD for the 2026 training registration system.

**Architecture:** Keep existing Next.js App Router, Prisma SQLite schema, server-action patterns, and service-layer tests. Add focused services/pages for dashboard analytics, admin accounts, enrollment detail/edit actions, richer class management, QR entry, and notification preview.

**Tech Stack:** Next.js 15, React 19, Prisma SQLite, Vitest, Playwright, XLSX, qrcode.

---

### Task 1: Dashboard Analytics

**Files:**
- Create: `src/server/dashboard.ts`
- Modify: `src/app/admin/(protected)/page.tsx`
- Test: `tests/server/dashboard.test.ts`

- [ ] Add service tests for totals, ready/notified counts, waitlist count, today count, organization ranking, QR/source counts, conversion rate, notification success rate.
- [ ] Implement `getAdminDashboard(prisma)`.
- [ ] Replace placeholder admin dashboard with KPI cards and class progress table.

### Task 2: Class Advanced Fields And QR Entry

**Files:**
- Modify: `src/server/classes.ts`
- Modify: `src/app/admin/(protected)/classes/class-form.tsx`
- Modify: `src/app/admin/(protected)/qrcodes/page.tsx`
- Test: `tests/server/admin-management.test.ts`, `tests/server/qrcode.test.ts`

- [ ] Extend class input tests to cover enrollment start/end, min open count, max formal count, waitlist enabled, planned start, location, duration, fee, checkin notice, attachment URL.
- [ ] Persist advanced class fields through create/edit forms.
- [ ] Add total registration entry QR code for `/` with `source=qr`.

### Task 3: Enrollment Detail And Operations

**Files:**
- Create: `src/server/enrollment-admin.ts`
- Create: `src/app/admin/(protected)/classes/[id]/enrollments/[enrollmentId]/page.tsx`
- Create: `src/app/admin/(protected)/classes/[id]/enrollments/[enrollmentId]/actions.ts`
- Modify: `src/app/admin/(protected)/classes/[id]/enrollments/page.tsx`
- Test: `tests/server/enrollment-admin.test.ts`

- [ ] Add service tests for editing learner info, deleting erroneous enrollment, and sending a single notification.
- [ ] Implement detail/edit/delete/single notification services.
- [ ] Add detail page and links from the enrollment table.

### Task 4: Admin Account Management

**Files:**
- Modify: `src/server/admin-users.ts`
- Create: `src/app/admin/(protected)/accounts/page.tsx`
- Create: `src/app/admin/(protected)/accounts/actions.ts`
- Modify: `src/components/admin/admin-shell.tsx`
- Test: `tests/server/admin-users.test.ts`

- [ ] Add service tests for creating admin users, hashing passwords, rejecting duplicate usernames, and enabling/disabling accounts.
- [ ] Implement account list/create/enable-disable actions and page.
- [ ] Add sidebar/mobile navigation entry.

### Task 5: Notification Preview And Final Verification

**Files:**
- Modify: `src/app/admin/(protected)/classes/[id]/notification/page.tsx`
- Test: `tests/e2e/admin-notification.spec.ts`

- [ ] Show a message preview on the notification edit page using current field values.
- [ ] Run `pnpm test`, `pnpm lint`, `pnpm typecheck`, `pnpm build`, `pnpm e2e`, and production smoke.
