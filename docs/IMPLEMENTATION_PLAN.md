# VaxiLink — Implementation Plan

> Actionable plan to resolve the gaps in [`HOW_IT_WORKS.md` §10](./HOW_IT_WORKS.md#10-gaps-logical-mismatches--recommendations).
> Each item keeps its original ID (G1–G28) so it maps 1:1 back to the analysis.
> Work is grouped into **6 phases** ordered by risk and dependency. Within a phase,
> items are independent unless a dependency is noted.

**Created:** 2026-06-21

---

## How to read this

Each task has:

- **Gap** — the ID and one-line problem.
- **Files** — primary files to change (paths relative to repo root).
- **Steps** — concrete implementation steps.
- **Done when** — acceptance criteria / how to verify.
- **Effort** — rough size: `S` (<½ day), `M` (½–2 days), `L` (2–5 days).

> ⚠️ **Before starting:** there are **no automated tests** in the repo for these
> flows. Phase 0 adds a minimal safety net so the security and schedule refactors
> can be verified. If you must skip it, at least add manual verification scripts
> (curl/Postman collection) for the auth and schedule endpoints.

---

## Phase Overview & Sequencing

| Phase | Theme | Gaps | Why this order |
|-------|-------|------|----------------|
| **0** | Test & verification scaffold | — | Enables safe verification of everything below |
| **1** | 🔴 Security & access control | G1–G6 | Highest risk; data exposure & privilege escalation |
| **2** | 🟠 Clinical / schedule engine | G7–G10 | Correctness of the core product; shared by many features |
| **3** | 🟠 Missing admin functionality | G11–G14 | Unblocks admin operations; depends on Phase 1 scoping |
| **4** | 🟡 Sync & notifications | G15–G18 | Reliability of field data & delivery |
| **5** | 🟡 Data integrity | G19–G22 | Prevents orphaned/corrupt data |
| **6** | 🟢 Polish & drift | G23–G28 | Cleanup, docs, DX |

**Critical path:** Phase 1 (scoping helpers) → Phase 2 (shared schedule module) →
Phase 3 (admin features reuse both). Phases 4–6 can proceed in parallel once
Phase 1 lands.

---

## Phase 0 — Test & Verification Scaffold

**Goal:** a minimal harness so security/scoping and schedule changes are verifiable.

### T0.1 — Backend integration test setup `M`
- **Files:** `backend/package.json`, new `backend/src/__tests__/`, test config (Vitest or Jest).
- **Steps:**
  1. Add a test runner (Vitest recommended — fast, TS-native).
  2. Add a test Supabase project or a transaction-rollback helper so tests don't pollute data.
  3. Write helper `createTestUser(role, kebele)` returning a token, reused across phases.
  4. Seed minimal fixtures: 2 kebeles, 2 HEWs, 2 caregivers, a few children + vaccines + schedule rules.
- **Done when:** `npm test` runs; helpers can mint tokens for each role.

### T0.2 — Auth/scoping smoke tests (red baseline) `S`
- Write **failing** tests asserting the *desired* behavior for G1–G5 (e.g. "caregiver A cannot GET caregiver B's child" currently returns 200 → should be 403). These become the acceptance gate for Phase 1.

---

## Phase 1 — 🔴 Security & Access Control (G1–G6)

> The backend uses the Supabase **service-role key**, so Postgres RLS does not
> protect API traffic. All scoping must be enforced **in the service/middleware
> layer**. This phase's central deliverable is a reusable scoping utility.

### T1.0 — Shared access-scoping utility `M` *(do first — others depend on it)*
- **Files:** new `backend/src/shared/utils/access.ts`.
- **Steps:**
  1. `assertCaregiverOwnsChild(profileId, childId)` → throws 403 unless `children.caregiver_profile_id === profileId`.
  2. `assertHewCanAccessChild(profileId, childId)` → throws 403 unless the child's `kebele_id` is in the HEW's active `hew_kebele_assignments`.
  3. `canAccessChild(user, child)` combining: admin ✓, caregiver→own, hew→kebele.
  4. `scopeChildrenQuery(query, user)` — applies caregiver/hew filters to a Supabase query builder (reuse `listMyChildren` logic from `children.service.ts:43`).
- **Done when:** unit-tested; used by G2 endpoints.

### G1 — Block privilege escalation via public registration `S`
- **Files:** `backend/src/modules/auth/schema/auth.schema.ts:7`, `backend/src/modules/auth/services/auth.service.ts:97`.
- **Steps:**
  1. Remove `admin` from the public register Zod enum → `z.enum(["caregiver","hew"])`.
  2. Defensively reject `role === "admin"` in `register()` even if the schema is bypassed.
  3. Add an **admin-only** `POST /profiles` (or `/auth/admin-register`) guarded by `requireRole("admin")` to provision admins/HEWs (reuse the existing `register` service internally).
  4. (Recommended) Gate HEW self-registration behind `employeeCode` verification against an allow-list table, or mark HEWs `is_active=false` until an admin approves.
- **Done when:** `POST /auth/register {role:"admin"}` returns 400; admins can only be created by an existing admin.

### G2 — Enforce ownership/kebele scoping on child reads & writes `L`
- **Files:** `children.routes.ts`, `children.service.ts` (`getChildById:112`, `listChildren:125`, `updateChild:161`, photo upload), `schedules.routes.ts` (`/compute`), `child-vaccine-records.routes.ts`, `immunization-card.routes.ts`.
- **Steps:**
  1. `GET /children` → route through `scopeChildrenQuery` (admin = all, caregiver = own, hew = kebele). Remove reliance on the separate `/me` endpoint as the only scoped path.
  2. `GET /children/:id`, `GET /schedules/compute`, `GET /children/:childId/vaccine-records`, `GET /immunization-card/:childId` (+ `/download`) → call `canAccessChild` before returning.
  3. `PUT /children/:id` → call `canAccessChild` (replace the partial controller check).
  4. `POST /children/:id/photo` → add `requireRole("caregiver","hew","admin")` + `canAccessChild`.
  5. On `POST /children` for a caregiver: force `caregiver_profile_id = req.user.id` and derive geography from the caregiver's profile (don't trust body) — overlaps with G19.
- **Done when:** Phase 0 cross-tenant tests return 403; admins still get full access.

### G3 — Restrict & scope analytics endpoints `M`
- **Files:** `backend/src/modules/analytics/routes/analytics.routes.ts`.
- **Steps:**
  1. Add `requireRole("admin","hew")` to all `/analytics/*` routes.
  2. For `hew` callers, scope results to their assigned kebeles (pass `req.user` into the service; filter by kebele). Admin = unrestricted.
  3. Ensure defaulter/zero-dose responses only return caregiver PII to admins (HEWs get their own kebele only).
- **Done when:** caregiver token → 403 on analytics; HEW sees only their kebele's data.

### G4 — Scope reminders / follow-ups / home-visits list & detail `M`
- **Files:** `reminders.routes.ts`, `followUps.routes.ts`, `home-visits.routes.ts` (+ services).
- **Steps:**
  1. `GET /reminders` & `/reminders/:id` → caregivers see only reminders for their own children; HEWs only their kebele; admin all.
  2. Restrict `/follow-ups` and `/home-visits` GET list/detail to `hew`/`admin`, scoped to kebele for HEWs.
- **Done when:** caregiver cannot enumerate other children's reminders/visits; GPS notes not leaked.

### G5 — Lock down feedback attachment upload `S`
- **Files:** `feedback.routes.ts` (`POST /:id/attachments`), `feedback.service.ts` (`addFeedbackAttachment`).
- **Steps:** Add an owner-or-admin check (submitter of the feedback or `requireRole("admin")`).
- **Done when:** a non-owner non-admin gets 403 attaching to someone else's feedback.

### G6 — Server-side route protection for the web dashboard `M`
- **Files:** new `web/src/middleware.ts`, `web/src/lib/axios.ts`, `web/src/store/authStore.ts`.
- **Steps:**
  1. Add Next.js `middleware.ts` that checks an auth cookie and redirects unauthenticated requests away from `(dashboard)` routes server-side.
  2. Move the token from `localStorage` to an **httpOnly, secure cookie** (set on login, cleared on logout) to remove XSS exposure; update the axios interceptor to rely on the cookie or read from a memory store hydrated server-side.
  3. Keep the client-side admin gate as defense-in-depth.
- **Done when:** hitting `/dashboard` unauthenticated 302s before any render; token not readable from JS.
- **Note:** AGENTS.md warns this is a non-standard Next.js 16 — validate middleware behavior against the local setup.

---

## Phase 2 — 🟠 Clinical / Schedule Engine (G7–G10)

> Deliver **one** schedule engine and have every consumer use it.

### T2.0 — Extract a shared schedule engine `L` *(do first)*
- **Files:** new `backend/src/shared/services/schedule-engine.ts`; refactor `schedules/services/schedules.service.ts:114`, `immunization-card/services/immunization-card.service.ts`, `reminders/services/reminders.service.ts`, `analytics/services/analytics.service.ts` (defaulters).
- **Steps:**
  1. Define `computeSchedule(child, rules, records)` returning per-rule `{ vaccine, dose, due_date, status, is_overdue }`.
  2. Status: `given | due | upcoming | overdue` — single definition.
  3. Make schedule-compute, the immunization card, the reminder generator, and analytics defaulters all call this one function. Delete the duplicated logic.
- **Done when:** the four consumers produce identical status/overdue for the same child (assert in a test).

### G7 — Apply `minimum_interval_days` `M` *(depends on T2.0)*
- **Files:** `backend/src/shared/services/schedule-engine.ts`.
- **Steps:**
  1. When computing dose N's `due_date`, take `max(DOB + recommended_age_days, prevDose.administered_on + minimum_interval_days)`.
  2. `prevDose` = the most recent administered dose of the same vaccine (dose N-1).
- **Done when:** a child whose dose 1 was given late has dose 2's due date pushed out by the interval (test).

### G8 — Validate vaccine recording `M`
- **Files:** `child-vaccine-records/schema/*.ts`, `child-vaccine-records/services/child-vaccine-records.service.ts:10`.
- **Steps:**
  1. Reject `administered_on` in the future or before the child's DOB.
  2. Require a matching `immunization_schedule_rules` row for `(vaccine_id, dose_number)` (or an explicit `is_supplemental` flag to allow off-schedule).
  3. Require dose N-1 to exist before recording dose N (configurable strictness).
- **Done when:** out-of-range dates and orphan dose numbers return 400.

### G9 — Fix card inconsistencies `S` *(depends on T2.0)*
- **Files:** `immunization-card/services/immunization-card.service.ts`, `schedules.service.ts` (`daysToAgeLabel:106`).
- **Steps:**
  1. Card now flags `overdue` (inherited from the shared engine).
  2. `completion_percentage` = `given mandatory doses / total mandatory rules`, clamped to ≤100% and counting only on-schedule records.
  3. Fix `daysToAgeLabel` to use weeks for <~12 weeks then months (42 days → "6 weeks").
  4. Fix the `vaccineIds.length < 50` guard (`:114`) — key the catalog-load decision off the full rule set, not the child's recorded-vaccine count.
- **Done when:** card overdue matches `/schedules/compute`; completion never exceeds 100%; ages labeled correctly.

### G10 — Correct `fully_vaccinated` semantics `S`
- **Files:** `analytics/services/analytics.service.ts` (`getCoverage:255`).
- **Steps:** Either (a) compute true completion (all mandatory doses given) for `fully_vaccinated`, or (b) rename the field to `vaccinated_children` and update web consumers (`web/src/components/dashboard/*`, `coverage-analytics/*`).
- **Done when:** the field name reflects its meaning; web dashboard reads the correct metric.

---

## Phase 3 — 🟠 Missing Admin Functionality (G11–G14)

### G11 — Build the User / HEW management module (web) `L`
- **Files:** new `web/src/app/(dashboard)/users/` (+ `[id]`), `web/src/components/users/*`; reuse existing `web/src/services/profiles.service.ts`, `hews` service, `authService.register`; add to `web/src/components/layout/nav-config.ts`.
- **Steps:**
  1. List page: users/HEWs with role, kebele, active status, search/filter (uses `listProfiles`).
  2. Create: provision HEW/admin accounts (uses the new admin-only register from G1).
  3. Detail/edit: update profile, deactivate (`deactivateProfile`), view/assign kebeles & caregivers (consumes G12 endpoints).
  4. Wire the nav entry + breadcrumbs.
- **Done when:** an admin can list, create, edit, deactivate, and assign HEWs end to end.
- **Depends on:** G1 (admin register), G12 (assignment endpoints).

### G12 — HEW assignment lifecycle (backend) `M`
- **Files:** `backend/src/modules/hews/routes|controller|service`, plus a reconciliation job.
- **Steps:**
  1. `POST /hews/:profileId/kebele-assignments` and `DELETE` / end-date one (set `ends_on`). Admin-only.
  2. `POST/DELETE /hews/:profileId/caregiver-assignments`. Admin-only.
  3. Reconciliation: when a HEW is assigned to a kebele, upsert `hew_caregiver_assignments` for all active caregivers already in that kebele (mirror the one-time logic in `auth.service.ts:51`). Expose as an idempotent function callable on assignment + as a maintenance script.
- **Done when:** a HEW can be moved to a new kebele and immediately sees that kebele's children/caregivers.

### G13 — Real heatmap or remove it `M`
- **Files:** `analytics/services/heatmap.service.ts:111`, `kebeles` table, web `useHeatmap`/`useAreaTree` + a new map component (or deletion).
- **Steps:**
  1. **Option A (build):** add `latitude/longitude` to `kebeles` (or derive a centroid), return them from `/analytics/heatmap`, and render a real heatmap on the dashboard.
  2. **Option B (remove):** delete the heatmap endpoint + unused web hooks if a real map isn't planned.
- **Done when:** the heatmap plots real points, or the dead endpoint/hooks are gone. *(Pick A or B — see Open Questions.)*

### G14 — Remove fabricated / inconsistent dashboard metrics `M`
- **Files:** `web/src/components/dashboard/use-dashboard-data.ts` (`:68`, `:100`, `:107-132`), `web/src/app/(dashboard)/settings/*`, `settings-data.ts`.
- **Steps:**
  1. Remove hardcoded stat-card deltas (`+4.2%` etc.) — compute from real trend data or hide the delta.
  2. Remove the silent fabricated-data fallback; show an empty state when the API returns nothing (match the zero-dose page's behavior).
  3. Standardize **one** defaulter definition (use `/analytics/defaulters`) across dashboard, coverage analytics, and rankings.
  4. Replace mocked Settings fixtures (login activity, system actions, sessions, 2FA) with real endpoints or clearly label them "not available".
- **Done when:** every number on the dashboard is real or visibly absent; defaulters mean the same thing everywhere.

---

## Phase 4 — 🟡 Sync & Notifications (G15–G18)

### G15 — Per-item sync results + real deletes `L`
- **Files:** `backend/src/modules/sync/{schema,service,types}` (`sync.service.ts:443`), `mobile/src/offline/{syncEngine,mutations,reconcile}.ts`, `mobile/src/store/syncStore.ts`.
- **Steps:**
  1. Change `/sync` response to return per-item `{ local_id, status: applied|conflict|rejected, server_id?, reason? }` instead of swallowing errors in empty catches.
  2. Mobile: on `rejected`/`conflict`, mark the queue item `failed` with the reason (stop rolling everything back to `pending` blindly); surface to the user.
  3. Implement soft-delete tombstones: support `action: "delete"` in `/sync` (set `is_active=false`), and have the mobile flush include delete items (currently excluded).
  4. Decide conflict policy: keep LWW but **require** `updated_at`; if missing, treat as conflict rather than silent client-win.
- **Done when:** a rejected offline change is reported to the client; an offline delete propagates; `delete` is no longer dead.

### G16 — Scope `/sync` pull `M`
- **Files:** `sync/services/sync.service.ts` (`getServerChanges:385`).
- **Steps:** Filter pulled rows by the caller's scope — caregiver → own children + their records; HEW → kebele children + records. Admin path (if any device syncs as admin) unchanged.
- **Done when:** a device only pulls rows it is authorized to see (verify payload doesn't include other kebeles).

### G17 — Broaden reminder delivery + retry `M`
- **Files:** `backend/src/services/notifications/reminderWorker.ts:57`, `reminders.service.ts`.
- **Steps:**
  1. For children with `caregiver_profile_id = null` (or zero-dose/overdue), notify the **assigned HEW(s)** for the child's kebele instead of silently marking `sent`.
  2. Only mark a reminder `sent` if at least one recipient was actually notified; otherwise `failed`.
  3. Add retry with backoff for `failed` reminders (cap attempts).
- **Done when:** unlinked/zero-dose children generate a HEW alert; failed sends retry; no silent `sent` with zero recipients.

### G18 — Fix feedback status vocabulary `S`
- **Files:** `feedback/schema/feedback.schema.ts:3`, `feedback/services/feedback.service.ts` (`:88`, `:244`).
- **Steps:** Collapse `new`/`pending` into one open state (recommend keeping `new` as the initial and counting `new` as pending in stats), or count both as "open" in `getFeedbackStats`.
- **Done when:** the admin "pending" stat reflects newly submitted feedback.

---

## Phase 5 — 🟡 Data Integrity (G19–G22)

### G19 — Validate & allow reassignment of `caregiver_profile_id` `M`
- **Files:** `children/services/children.service.ts` (`createChild:83`, `updateChild:161`).
- **Steps:**
  1. On create, verify `caregiver_profile_id` references an existing profile with role `caregiver` (or default to the creating caregiver — overlaps G2).
  2. Add `caregiver_profile_id` to `updateChild`'s safe fields, guarded by `requireRole("hew","admin")` (controlled reassignment, e.g. on household transfer).
- **Done when:** children can't be created with an invalid caregiver; authorized reassignment works.

### G20 — Standardize soft deletes `M`
- **Files:** `households.service.ts:152`, `vaccines.service.ts:86`, `caregivers.service.ts:93`, `hews.service.ts` delete.
- **Steps:** Convert hard deletes of referenced entities to soft delete (`is_active=false`); update list queries to filter inactive by default. Keep child soft-delete as the model.
- **Done when:** deleting a household/vaccine/caregiver/HEW no longer risks FK orphaning; lists hide inactive rows.

### G21 — Stop `completeHomeVisit` wiping notes `S`
- **Files:** `home-visits/services/home-visits.service.ts:122`.
- **Steps:** Only update `notes` when provided in the body (drop the `notes ?? null` overwrite).
- **Done when:** completing a visit without a notes field preserves existing notes.

### G22 — Atomic content view counter `S`
- **Files:** `educational-content/services/educational-content.service.ts:365`.
- **Steps:** Replace read-then-write with an atomic increment (Supabase RPC / `rpc('increment_views')` or `update ... set views = views + 1`). Optionally throttle the public `POST /:id/view`.
- **Done when:** concurrent views don't lose increments.

---

## Phase 6 — 🟢 Polish & Drift (G23–G28)

| Gap | Task | Files | Effort |
|-----|------|-------|--------|
| **G23** | Update AGENTS.md/CLAUDE.md to match reality (AsyncStorage, write-only offline; remove SQLite/`src/database`/`features`/`screens` claims). Remove unused `expo-sqlite` dep. | `AGENTS.md`, mobile `package.json` | S |
| **G24** | Wrap hardcoded English strings in `t()` across caregiver onboarding, child screens, clinics, notifications labels. | `mobile/app/(main)/(caregiver)/*`, `shared/*`, locale files | M |
| **G25** | Wire real OS permission requests in onboarding; implement deep-link token for `reset-password` (remove `"temp-token"`); fix About/Support `#` links; resolve kebele/caregiver names on HEW assignment screens. | `mobile/app/(onboarding)/permissions.tsx`, `(auth)/reset-password.tsx`, `shared/about.tsx`, `my-assignments.tsx`, `my-kebeles.tsx` | M |
| **G26** | Remove dead `optionalAuth`; dedupe `verifyAreaChain` into a shared util; replace analytics unbounded `IN (...)` with `LEFT JOIN ... IS NULL`/RPC; invalidate analytics cache on writes. | `middlewares/auth.ts`, `children.service.ts:11` + `households.service.ts:10`, `analytics.service.ts:18,92` | M |
| **G27** | Type `requireRole` with the role union (`UserRole[]`) so typos fail to compile. | `backend/src/middlewares/auth.ts:57`, role types | S |
| **G28** | Wire the web "Forgot password?" button to the existing `forgotPassword` service. | `web/src/app/login/page.tsx:182` | S |

---

## Open Questions (decide before/while building)

1. **HEW self-registration (G1):** keep open self-registration with an `employeeCode` allow-list, or require admin approval (`is_active=false` until approved)? Affects T1/G1 and the G11 admin UI.
2. **Heatmap (G13):** build a real coordinate-based heatmap, or remove the feature? Determines Option A vs B.
3. **Sync conflict policy (G15):** is Last-Write-Wins acceptable for clinical records, or should vaccine records be append-only/never-overwritten once recorded?
4. **Off-schedule doses (G8):** should supplemental/campaign doses outside the standard schedule be allowed via an explicit flag, or strictly rejected?
5. **Token storage (G6):** confirm the non-standard Next.js 16 setup supports `middleware.ts` + httpOnly cookies as expected.

---

## Suggested Milestones

- **M1 — Secure release:** Phase 0 + Phase 1. No data over-exposure, no admin self-registration. *Ship before any wider rollout.*
- **M2 — Correct clinical core:** Phase 2. Schedules, cards, reminders, and analytics agree and respect dose intervals.
- **M3 — Admin complete:** Phase 3. User/HEW management + honest dashboards.
- **M4 — Reliable field ops:** Phase 4 + Phase 5. Trustworthy sync, delivery, and data integrity.
- **M5 — Polish:** Phase 6.
