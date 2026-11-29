---
name: WGXY migration
description: Key decisions and constraints for the WGXY pnpm_workspace port — what is NOT obvious from reading the code.
---

# WGXY training-registration — durable decisions

**Scope:** migration-only, no new features; strict typecheck skipped (esbuild bundles without it).

**apiSend arg order:** `apiSend(path, method, payload)` — NOT `(method, path, payload)`. Two call sites had this reversed (class-form, settings) and caused silent 404s.
**Why:** esbuild doesn't typecheck, so the wrong arg order compiles and fails silently at runtime.

**AdminShell ownership:** `AdminShell` lives in `App.tsx`'s `AdminRoute` wrapper only. `RequireAdmin` must NOT wrap with `AdminShell` — doing so causes double-shell rendering.
**Why:** App.tsx already wraps: `<RequireAdmin><AdminShell>{children}</AdminShell></RequireAdmin>`.

**listAdminUsers must never return passwordHash:** use explicit `select` projection (`id, username, displayName, role, enabled, createdAt, updatedAt`). Raw `findMany()` without select returns the hash to the browser client.

**SESSION_SECRET required in production:** `env.ts` throws on startup if `SESSION_SECRET` is unset and `NODE_ENV=production`. Dev fallback is intentionally named to be obviously insecure.

**Site settings:** `SiteSetting` (key/value) Prisma model with 6 seeded defaults. Admin: PUT `/admin/settings`. Public: GET `/public/settings`. `PublicPageShell` uses queryKey `public-settings`.
**Why:** admin-configurable site name, logo, contact info without code deploys.

**Admin nav isActive:** use `pathname.startsWith(href)` not string includes — `/admin/classes/:id/enrollments` must highlight "班次管理", not "学员名单".
