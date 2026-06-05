**Backend Implementation Plan**

This document provides a step-by-step, hierarchical plan to implement the VaxiLink backend one feature at a time. It aligns with project conventions in [AGENTS.md](AGENTS.md) and the database schema in [supabase/migrations/20260604_initial_schema.sql](supabase/migrations/20260604_initial_schema.sql). Implement features vertically (schema → API → state → UI → offline → sync) and keep changes small and testable.

**Prerequisites**

- **Repo:** Ensure the repo builds and tests pass. Review [backend/src/app.ts](backend/src/app.ts) for the current Express skeleton.
- **DB backup:** Always back up dev/prod before running migrations.
- **Migrations:** create anew sql file to paste and run in sql editor of supabase.

**High-level phases (one feature at a time)**

1. Core infra & scaffolding
2. Authentication & profiles
3. Geography & area models (zones/woredas/kebeles)
4. Households, caregivers, HEWs
5. Clinics & facility data
6. Vaccines, schedules, and rules
7. Child registration & vaccine records
8. Reminders & follow-ups (notifications)
9. Sync engine and offline reconciliation
10. Analytics, dashboards, and SSE
11. Security, RLS, and deployment

**Phase 1 — Core infra & scaffolding**

- **Goal:** project structure, config, env, linting, and basic routes.
- **Tasks:**
  - Create feature scaffolding under `backend/src` per [AGENTS.md](AGENTS.md): `modules`, `routes`, `controllers`, `services`, `validators`, `database`, `types`, `config`, `events`.
  - Add a centralized `config` loader (`src/config/index.ts`) to read env and validate with Zod.
  - Add DB client wrapper for Supabase/Postgres access in `src/database/index.ts`.
  - Add error classes and a typed response helper to unify API responses.
  - Add basic health and metrics routes (already partially in `backend/src/app.ts`).
  - Tests: add a smoke test that starts `app` and calls `/health`.

**Phase 2 — Authentication & profiles**

- **Goal:** implement authentication flows and user profile management.
- **Notes:** project uses Supabase Auth — prefer verifying JWTs on backend using Supabase client or `@supabase/supabase-js`.
- **Tasks:**
  - Implement `auth` middleware to validate bearer token and populate `req.user` (profile id).
  - Create `modules/auth/controller.ts`, `service.ts`, `routes.ts`.
  - Implement `profiles` CRUD in `modules/profiles` and validate input with Zod.
  - Add tests for auth middleware and profile endpoints.

**Phase 3 — Geography & area models**

- **Goal:** surface regions/zones/woredas/kebeles in the API and seed baseline data.
- **Tasks:**
  - Confirm migration includes `zones` and FK chains (see [supabase/migrations/20260604_initial_schema.sql](supabase/migrations/20260604_initial_schema.sql)).
  - Build `modules/areas` (controllers + services + routes): endpoints to list/create/read regions, zones, woredas, kebeles.
  - Add validation and unique constraint error handling.
  - Create a `scripts/seed_areas.ts` to load canonical Ethiopian administrative data (CSV/JSON) into DB.
  - Tests: verify hierarchical lookups (kebele → woreda → zone → region).

**Phase 4 — Households, caregivers, HEWs**

- **Goal:** implement household and role-specific profile types and assignments.
- **Tasks:**
  - Implement `modules/households`, `modules/caregivers`, and `modules/hews`. Use the DB tables in migration (households, caregiver_profiles, hew_profiles, hew_kebele_assignments).
  - Enforce area scoping: when creating a caregiver/household, ensure provided `kebele_id` belongs to the given `woreda_id/zone_id/region_id` (service-level checks).
  - Add endpoints for HEW assignments and active-range checks.
  - Tests: creation + assignment + permission checks.

**Phase 5 — Clinics & facility data**

- **Goal:** CRUD for clinics and ability to query by area and proximity.
- **Tasks:**
  - Implement `modules/clinics` with CRUD, area indexes, and optional geo queries (lat/lon bounding box).
  - Seed common facilities or provide admin CSV upload.
  - Tests: clinic list filtered by kebele/woreda/zone.

**Phase 6 — Vaccines, schedules, and rules**

- **Goal:** vaccine catalog and schedule rule engine.
- **Tasks:**
  - Implement `modules/vaccines` and `modules/schedules` reflecting `vaccine_catalog` and `immunization_schedule_rules` tables.
  - Provide an API to compute recommended doses for a child by DOB and their record history.
  - Tests: schedule generation for sample DOBs and record scenarios.

**Phase 7 — Child registration & vaccine records**

- **Goal:** register children, record vaccinations, and keep immutable audit trails.
- **Tasks:**
  - Implement `modules/children` and `modules/childVaccineRecords` with input validation (Zod).
  - Enforce `child_vaccine_records_unique` constraint at service layer and gracefully handle conflicts.
  - Audit: `recorded_by_profile_id` and source (offline/web/sync) must be recorded.
  - Tests: registration, duplicate prevention, and permissions (HEW/caregiver).

**Phase 8 — Reminders & follow-ups (notifications)**

- **Goal:** schedule reminders (push/sms/email) and follow-up visit management.
- **Tasks:**
  - Implement `modules/reminders` and `modules/followUps` using `reminders` and `child_follow_up_visits` tables.
  - Add a background worker (simple cron or queue) to process due reminders and dispatch via a notifications service.
  - Integrate with Expo push and an SMS provider (adapter pattern in `services/notifications`).
  - Tests: queued reminders, retry/failure handling.

**Phase 9 — Sync engine and offline reconciliation**

- **Goal:** robust offline-first sync for mobile clients.
- **Tasks:**
  - Design a sync endpoint that accepts batched changes with local IDs, mapping to server IDs and returning reconciliation operations.
  - Implement idempotent create/update semantics and conflict resolution policy (server wins for critical fields, provide merge hints where safe).
  - Record `source` and `created_by_profile_id` on records to aid reconciliation.
  - Tests: offline queue replay, duplicate submission, and conflict reconciliation.

**Phase 10 — Analytics, dashboards, and SSE**

- **Goal:** provide SSE endpoints and aggregate stats for dashboards.
- **Tasks:**
  - Create aggregation queries for coverage, zero-dose identification, and defaulter lists.
  - Implement SSE subscriptions for real-time updates to the dashboard.
  - Add `modules/analytics` with caching and scheduled aggregation jobs.

**Phase 11 — Security, RLS, and deployment**

- **Goal:** ensure data protection with RLS and safe deployment.
- **Tasks:**
  - Review RLS policies in [supabase/migrations/20260604_initial_schema.sql](supabase/migrations/20260604_initial_schema.sql). Test admin vs HEW vs caregiver access flows.
  - Ensure all endpoints validate permissions server-side (double-check guards even with RLS enabled).
  - Add CI jobs: lint, typecheck, unit tests, run migration SQL (against ephemeral DB) and run integration smoke tests.
  - Add monitoring, error reporting (Sentry), and database backups.

**Cross-cutting concerns & conventions**

- **Validation:** Use Zod for all request bodies and shared DTOs.
- **Responses:** unified JSON shape: `{ success: boolean, data?: any, error?: string }`.
- **Types:** central `src/types` for DB and API types.
- **Logging:** follow existing `src/middlewares/logger.ts`. Add structured logs in services.
- **Transactions:** wrap multi-table operations in Postgres transactions.
- **Testing:** unit tests for controllers/services; integration tests for end-to-end flows.

**Developer checklist for each feature**

1. Add/modify migration(s) (preserve idempotence, use transactions).
2. Add DB seeds if needed.
3. Implement services and data access logic in `src/modules/<feature>/service.ts`.
4. Implement controllers and routes in `src/modules/<feature>/controller.ts` and `routes.ts`.
5. Add Zod validators in `src/modules/<feature>/validators.ts`.
6. Add unit tests for service; add integration test for route.
7. Update docs and Postman collection (`/docs/postman_collection.json`).
8. Run the migration in staging, run tests, then deploy.

**Immediate next actions I can take for you**

- Create the `backend/src` scaffolding and example module (auth + profiles) with Zod validation and tests.
- Add a safe migration/seeding script for `zones` and a CSV import helper.
- Create a Postman/OpenAPI draft for the core endpoints.

Choose one immediate task and I'll implement it next.
