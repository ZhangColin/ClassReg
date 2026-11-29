# WGXY Training Registration

A Next.js application for publishing training classes, collecting registrations, managing admin review, exporting enrollment data, and recording notification activity. Local development keeps the lightweight SQLite setup, while the recommended production target is a web container backed by PostgreSQL.

## Local Setup

1. Install Node.js 22 and enable Corepack.
2. Install dependencies:

```bash
corepack pnpm install
```

3. Create optional local environment settings:

```bash
cp .env.local.example .env.local
```

4. Initialize and seed the local SQLite database:

```bash
corepack pnpm db:reset
```

5. Start the development server:

```bash
corepack pnpm dev
```

The app runs at `http://127.0.0.1:3000` by default.

## Default Admin Login

The seed creates the initial admin user from environment variables:

- Username: `ADMIN_INITIAL_USERNAME` (`admin` by default)
- Password: `ADMIN_INITIAL_PASSWORD` (`ChangeMe123!` by default)

Change these values before production release, and use a strong `SESSION_SECRET`.

## Test Commands

```bash
corepack pnpm test
corepack pnpm e2e
corepack pnpm smoke
corepack pnpm typecheck
```

`corepack pnpm smoke` checks `APP_BASE_URL` or `http://127.0.0.1:3000` and requires `/` and `/admin/login` to return successful HTTP responses.

## Production Build

```bash
corepack pnpm build
corepack pnpm start
```

For the PostgreSQL production build used by Docker:

```bash
corepack pnpm run build:postgres
```

For production, set at least `DATABASE_URL`, `APP_BASE_URL`, `SESSION_SECRET`, `ADMIN_INITIAL_USERNAME`, `ADMIN_INITIAL_PASSWORD`, school contact values, and SMS values in the runtime environment.

## Docker Release

Build and run with Docker Compose:

```bash
cp .env.example .env
docker compose up --build
```

Compose starts two services:

- `db`: PostgreSQL 16 with a named Docker volume `postgres_data`
- `app`: the Next.js application container

On startup the app runs:

```bash
prisma migrate deploy --schema prisma/postgres/schema.prisma
tsx prisma/seed.ts
next start
```

The seed is idempotent: it inserts default classes and the initial admin account if they do not already exist.

Before deploying, change these values in `.env`:

```env
POSTGRES_PASSWORD="replace-with-a-strong-database-password"
DATABASE_URL="postgresql://wgxy:replace-with-a-strong-database-password@db:5432/wgxy?schema=public"
APP_BASE_URL="https://your-domain.example"
SESSION_SECRET="at-least-32-random-characters"
ADMIN_INITIAL_PASSWORD="replace-with-a-strong-admin-password"
```

## Managed PostgreSQL

If you use a managed database such as Aliyun RDS, TencentDB, Supabase, Neon, or another PostgreSQL service, point `DATABASE_URL` at that database:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DB_NAME?schema=public"
```

In cloud container platforms, you can deploy only the app image and provide the same runtime variables. The Docker image already uses `prisma/postgres/schema.prisma` and `prisma migrate deploy`, so no local SQLite file is used in production.

For an app-only Compose deployment that connects to an external PostgreSQL service:

```bash
cp .env.external-db.example .env
docker compose -f docker-compose.external-db.yml up -d --build
```

Chinese step-by-step deployment notes are available in `DEPLOYMENT.md`.

## SMS Simulated Mode

`SMS_PROVIDER=simulated` is the safe default for local, QA, and trial deployments. It lets the application exercise notification flows without sending real text messages or requiring provider credentials. Configure `SMS_ACCESS_KEY`, `SMS_ACCESS_SECRET`, `SMS_SIGN_NAME`, and `SMS_TEMPLATE_ID` only when the deployment is connected to an approved SMS provider.

## PRD Acceptance Checklist

- Public class list and registration entry are available from `/`.
- Admin login is available from `/admin/login`.
- Initial admin credentials are seeded from environment variables.
- Local development can use SQLite under `data/`.
- Production Docker deployment uses PostgreSQL migrations, seed, and Next.js start.
- Smoke checks cover the public home page and admin login page.
- SMS defaults to simulated mode until real provider credentials are configured.
