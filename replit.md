# 国家文化和旅游干部学院 培训报名系统 (WGXY)

A Chinese-language training-class registration system: the public side lets learners browse training classes and enroll (formal or waitlist), and the admin side manages classes, enrollments,开班通知 (start notifications), QR codes, operation logs, and admin accounts.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/api-server run db:push` — push DB schema changes to database (additive only; never run with --force-reset)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/api-server` — Express + Prisma backend. DB schema: `prisma/schema.prisma`. Business logic in `src/server/`, `src/domain/`, `src/lib/`. Routes in `src/routes/` (`public.ts`, `admin.ts`). Admin + classes are seeded on startup.
- `artifacts/wgxy` — Vite + React + wouter frontend (slug `wgxy`, previewPath `/`). Theme in `src/index.css`. API client in `src/lib/api.ts`. Date helpers in `src/lib/china-time.ts`. Public pages in `src/pages/public/`, admin pages in `src/pages/admin/`. Routes wired in `src/App.tsx`.

## Architecture decisions

- Ported from a Next.js app (backup in `.migration-backup/`); Next.js App Router routes → wouter routes, Next API routes → Express routes, all original server/domain/lib logic reused.
- Frontend talks to the backend at `/api` (see `src/lib/api.ts`). Admin pages use TanStack Query + fetch-based mutations; admin routes are guarded by `RequireAdmin` (checks `/admin/session`) wrapped in `AdminShell`.
- Dates cross the wire as ISO strings; always format via `src/lib/china-time.ts` helpers.

## Product

- Public: browse training classes, view details, enroll (formal or waitlist), enrollment success/waitlist pages, and a tokenized 开班通知 (start notification) detail page at `/notice/:token`.
- Admin: login, dashboard, class CRUD, per-class enrollment lists + detail (status/info edits, single notify, delete), bulk 开班通知 send/save, all-enrollments view, operation logs, notification logs, QR codes, and admin account management.

## User preferences

- Migration scope only: no new features beyond the original app. Strict typecheck is not required (esbuild bundles without typechecking); `@ts-ignore` / `Record<string, any>` are acceptable.

## Gotchas

- Seeded admin credentials: `admin` / `ChangeMe123!`.
- Excel export is a plain anchor to `/api/admin/classes/:id/enrollments/export` (not a fetch).
- wouter `base` is `import.meta.env.BASE_URL` (trailing slash stripped); use base-relative paths for navigation.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
