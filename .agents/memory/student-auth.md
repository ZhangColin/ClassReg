---
name: Student (学员) role & auth
description: How the student login role works alongside admin auth in WGXY
---

# Student role

WGXY has a 学员 (student) role separate from admin. Students are identified by **mobile** (one account per phone), and an account is created **only lazily at class-enrollment time** (inside the `registerForClass` transaction) — there is intentionally **no standalone signup**.
  - **Why:** the product owner explicitly wants browsing + enrolling to stay open (no login required), with the account formed automatically from the mobile + password set on the enrollment form; login exists only to review one's own enrollments afterward. A standalone "立即注册" window was built once and then removed at the owner's request to avoid confusing learners into thinking they must register first.

## Key design decisions

- **Account keyed by mobile, not per-enrollment.** One person can enroll in many classes (`Enrollment @@unique([classId, mobile])`), so the password lives on a dedicated `Student` model keyed by `mobile @unique`, created inside the `registerForClass` transaction.
  - **Why:** login aggregates all enrollments for a mobile; password must be stable across multiple enrollments.
  - **How to apply:** when touching registration, keep the student upsert in the same transaction. If the mobile already has a Student, the entered password MUST match (reject with a `password` field error) — never silently overwrite an existing password.

- **Separate session cookie + token `kind`.** Admin uses cookie `wgxy_admin_session`; student uses `wgxy_student_session` with JWT payload `{studentId, mobile, kind:"student"}`. The student verifier rejects tokens without `kind==="student"`.
  - **Why:** a student token must never be accepted as an admin session, and vice versa.

- **"同一个入口" = one login page, two tabs.** The login page (`/login` and `/admin/login`, same component) has 学员登录 / 管理员登录 tabs. Student tab → `POST /api/student/login` → `/student`; admin tab unchanged → `/admin`.

- **Class basic info reuse.** Student dashboard links each enrollment to the existing public class detail page `/classes/:id` so the info is identical to registration time. `getPublicClass` was widened to include `ENDED` status so students can still view ended classes they enrolled in.

## Gotchas
- Class enrollment endpoint is `POST /api/enrollments` (NOT `/public/classes/:id/register`). Browsing (`/`, `/classes/:id`) and enrolling are public — no auth guard; only `/student` and `/admin/*` are guarded.
- Gender enum values are Chinese `男`/`女` (see `domain/constants.ts`).
- `python3` is not on shell PATH; parse JSON in curl tests with `node -e`.
