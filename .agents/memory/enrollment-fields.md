---
name: Enrollment registration field changes
description: Where to touch when adding/changing a learner registration field in WGXY
---

# Adding or changing a registration field

The registration field set is duplicated across several layers. When adding or
changing a field, update ALL of these or data silently drops / validation diverges:

1. `artifacts/api-server/prisma/schema.prisma` — `Enrollment` model column (then `prisma db push` + generate).
2. `artifacts/wgxy/src/domain/validation.ts` — frontend Zod `registrationSchema` + `registrationMessages`.
3. `artifacts/api-server/src/domain/validation.ts` — backend Zod `registrationSchema` + `registrationMessages` (a SEPARATE copy that must stay in sync with the frontend one).
4. `artifacts/wgxy/src/components/public/registration-form.tsx` — form payload (`formData.get`) + the `<Field>`/component render.
5. `artifacts/api-server/src/server/enrollments.ts` — `enrollment.create` data mapping.
6. `artifacts/api-server/src/server/enrollment-admin.ts` — `EnrollmentInfoInput` type + `enrollmentInfoSchema` (admin edit).
7. `artifacts/wgxy/src/pages/admin/classes/enrollment-detail.tsx` — admin edit form field + `onSaveInfo` mapping.
8. `artifacts/api-server/src/domain/export.ts` — Excel `ENROLLMENT_EXPORT_HEADERS` + `EnrollmentExportSource` + row mapping.

**Why:** frontend and backend each have their own `domain/validation.ts`; editing only one passes client checks but fails (or skips) server-side, or vice versa.

**How to apply:** grep the field name (e.g. `ethnicity`, `mobile`) across both `artifacts/wgxy/src` and `artifacts/api-server/src` to find every touch point before declaring done.
