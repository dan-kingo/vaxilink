# VaxiLink — How the System Works

> A practical, role-based guide to how VaxiLink works end to end: what each role
> (Admin, HEW, Caregiver) can do, the full flow behind every feature, and where
> the system has gaps, logical mismatches, or things that look implemented but
> aren't. Written from a full read of the backend, web dashboard, and mobile app.

**Last analyzed:** 2026-06-21

---

## 1. What VaxiLink Is

VaxiLink is a digital immunization platform for Ethiopia's health system. It helps:

- **Caregivers** track their children's vaccination schedule, get reminders, read health education, find clinics, and give feedback — from a mobile app that works offline.
- **Health Extension Workers (HEWs)** register children, record vaccinations in the field (offline-first), plan follow-ups and home visits, and monitor zero-dose children in their assigned kebele — from the same mobile app.
- **Health Administrators** monitor coverage, zero-dose hotspots, defaulters, manage educational content, and moderate community feedback — from a web dashboard.

The platform is **location-aware**: everyone belongs to a geography hierarchy
(`Region → Zone → Woreda → Kebele`), and HEWs see only children in their assigned kebele.

### The three clients

| Client | Tech | Primary users |
|--------|------|---------------|
| **Mobile app** | React Native + Expo (Expo Router), Zustand, TanStack Query | Caregivers, HEWs |
| **Web dashboard** | Next.js 16 (App Router), Zustand, TanStack Query, Recharts | Admins only |
| **Backend API** | Express + TypeScript, Supabase (Postgres + Auth + Storage) | — |

Realtime is intended to flow over **Server-Sent Events (SSE)**, and offline writes
flow through a **queue → `/sync` reconciliation** engine. (See §8 and §9 for how
much of that is actually wired up.)

---

## 2. Core Concepts & Data Model

Everything hangs off a few central entities. Understanding these makes every role flow obvious.

```
auth.users (Supabase credentials)
   └─ profiles (1:1)  ── role: caregiver | hew | admin
        ├─ region_id / zone_id / woreda_id / kebele_id   (geography)
        ├─ caregiver_profiles   (extension row, only for caregivers)
        └─ hew_profiles         (extension row, only for HEWs; has employee_code)

children
   ├─ caregiver_profile_id → profiles      (who owns the child)
   ├─ household_id → households
   ├─ region/zone/woreda/kebele_id         (denormalized geography)
   └─ created_by_profile_id

vaccine_catalog ──< immunization_schedule_rules (vaccine + dose + recommended age)
       │
       └──< child_vaccine_records (child + vaccine + dose, unique)

HEW links:
   hew_kebele_assignments     (HEW ↔ kebele,  many-to-many, is_primary)
   hew_caregiver_assignments  (HEW ↔ caregiver, many-to-many)

Support tables: clinics, reminders, child_follow_up_visits, home_visits,
                notifications, push_tokens, educational_content (+versions/media),
                community_feedback (+status_history / messages / attachments)
```

### Key relationships in plain English

- A **child belongs to one caregiver** (`children.caregiver_profile_id`) and lives in one kebele.
- A **HEW reaches children indirectly**: there is *no* HEW→child link. A HEW sees a child only because `children.kebele_id` matches one of the HEW's `hew_kebele_assignments`.
- A **vaccination schedule is never stored** — it is *computed on the fly* from `immunization_schedule_rules` + the child's date of birth + which doses already exist in `child_vaccine_records`.
- A **caregiver is auto-linked to HEWs** in their kebele at registration time (see §5.1).

---

## 3. Authentication & Roles (shared by all clients)

### 3.1 How identity works

- **Supabase Auth** issues the JWT (access + refresh tokens). The backend does **not** mint its own tokens.
- The backend talks to Postgres using the **service-role key** (a singleton client). This is important: it means **Postgres Row-Level Security (RLS) is bypassed** for all API traffic. RLS policies exist in the schema but only protect *direct* Supabase access — they do **not** protect the Express API. (This has security consequences — see §10.)

### 3.2 The three roles

`caregiver | hew | admin` — defined as a Postgres enum and mirrored in Zod/TypeScript. They are consistent everywhere.

| Role | Where they work | How the role is set |
|------|-----------------|---------------------|
| `caregiver` | Mobile app | Self-selected at registration; creates a `caregiver_profiles` row |
| `hew` | Mobile app | Self-selected at registration; requires `employeeCode`; creates `hew_profiles` + a primary kebele assignment |
| `admin` | Web dashboard | Self-selected at registration *(see gap in §10)* or assigned by another admin |

### 3.3 Auth flow (request → middleware → controller → service)

1. Client sends `Authorization: Bearer <token>`.
2. **`authenticate` middleware** (`backend/src/middlewares/auth.ts:16`): validates the token via Supabase, loads the `profiles` row, rejects deactivated accounts (`is_active = false` → 403), attaches the profile to `req.user`.
3. **`requireRole(...roles)`** (`auth.ts:57`): checks `req.user.role` against an allow-list, 403 otherwise. This is the **only effective access-control layer** for API traffic.
4. Controller validates the body with Zod, calls the service, returns a consistent `{ success, data }` envelope.

### 3.4 Endpoints

`POST /auth/register | login | refresh | logout | forgot-password | reset-password`
(all public) and `POST /auth/change-password` (authenticated).

> **Note:** Registration uses a throwaway Supabase client per call so that sign-in
> operations don't downgrade the shared service-role client to a lower privilege —
> a deliberate, documented safeguard (`backend/src/database/index.ts:22`).

---

## 4. ADMIN — Full Flow (Web Dashboard)

The web app is an **admin-only read & moderation console**. HEWs and caregivers never use it (they appear only as *data*). Auth is enforced client-side: non-admins are rejected at login, and dashboard routes redirect to `/login` until the persisted session rehydrates.

### 4.1 Login

`/login` → `POST /auth/login`. If `profile.role !== "admin"`, the session is cleared and an error is shown ("This portal is restricted to administrator accounts"). On success, the session + profile persist to `localStorage` and the user lands on `/dashboard`.

### 4.2 Admin features, screen by screen

| Screen | What the admin does | Backend APIs used |
|--------|---------------------|-------------------|
| **Dashboard** (`/dashboard`) | National overview: stat cards (children, zero-dose, etc.), coverage-trend chart, Ethiopia choropleth map, regional ranking table, recent activity feed | `GET /analytics/overview`, `/analytics/coverage?level=region`, `/analytics/coverage-trend`, `/analytics/recent-activity` |
| **Coverage Analytics** (`/coverage-analytics`) | Drill down Region → Zone → Woreda → Kebele, date filters, coverage trends, vaccination-status bars, breakdown table, CSV export | `GET /analytics/coverage` (two levels), `/analytics/coverage-trend`, `/analytics/defaulters` |
| **Zero-Dose Monitoring** (`/zero-dose`) | Identify zero-dose children, per-kebele table with risk levels, regional comparison, recommended actions, CSV export | `GET /analytics/zero-dose`, `/analytics/coverage`, `/analytics/overview`, `/analytics/coverage-trend` |
| **Education Content** (`/education`, `/new`, `/[id]`) | Create/edit/publish educational content (rich text, media, thumbnails, attachments), workflow transitions, versions | `GET/POST/PUT/DELETE /educational-content`, `/stats`, `/{id}/publish`, `/unpublish`, `/workflow`, `/thumbnail`, `/attachments`, `/media` |
| **Feedback Moderation** (`/feedback`, `/[id]`) | Triage community/HEW feedback: filter, reply, add resolution notes, change status, escalate to woreda office, resolve, delete | `GET /feedback`, `/stats`, `/{id}`, `PUT /{id}/status`, `/notes`, `/resolve`, `POST /{id}/escalate`, `/messages`, `/attachments` |
| **Notifications** (`/notifications`) | Review alerts by category/priority, mark read/resolve/delete, mark all read | `GET /notifications`, `/stats`, `/unread-count`, `PUT /{id}/read`, `/read-all`, `/{id}/resolve` |
| **Settings** (`/settings`) | Edit own profile/avatar/password, preferences (theme/language/timezone), 2FA toggle | `GET/PUT /profiles/me`, `/profiles/avatar`, `/auth/change-password` |

### 4.3 The admin journey

```
Login (admin only)
  → Dashboard (national KPIs, coverage trend, map, rankings, activity)
  → Coverage Analytics (drill into a region/zone/woreda, export)
  → Zero-Dose Monitoring (find hotspots, risk levels, export)
  → Education (author and publish health content for caregivers/HEWs)
  → Feedback (moderate, reply, escalate, resolve)
  → Notifications (review system alerts)
  → Settings (manage own account)
  → Logout
```

> **Realtime:** The web app has **no SSE/EventSource**. The only "live" element is
> the sidebar unread-notification badge, which **polls every 60 seconds**. Everything
> else refetches on load or manual invalidation.

---

## 5. HEW — Full Flow (Mobile App)

After login, `(main)/index.tsx` reads `profile.role` and routes HEWs into the `(hew)` screen group. HEWs are the field workforce; their work is **offline-first for writes**.

### 5.1 How a HEW gets their children

1. At registration the HEW provides an `employeeCode`; the backend creates `hew_profiles` + a **primary `hew_kebele_assignments`** row for their kebele.
2. The children list (`(hew)/(tabs)/children.tsx`) calls `GET /children` scoped to the HEW's `profile.kebele_id`.
3. When a **caregiver registers** in that kebele, the backend auto-creates a `hew_caregiver_assignments` row linking every active HEW in that kebele to the new caregiver.

### 5.2 HEW features, screen by screen

| Screen | What the HEW does | Backend / offline path |
|--------|-------------------|------------------------|
| **Dashboard** (`(hew)/(tabs)/index`) | KPI cards: total/active/zero-dose children, pending reminders; recent activity; quick actions | `GET /analytics/overview`, `/analytics/recent-activity` |
| **Children** (`(tabs)/children`) | Browse children in their kebele, open a child | `GET /children` (kebele-scoped) |
| **Register child** (`add-child` — shared flow) | Create a new child record | `POST /children` → offline queue if no connectivity |
| **Record vaccine** (`record-vaccine`) | Pick vaccine + dose + date + batch, record an administered dose | `POST /children/:childId/vaccine-records` (offline-capable) |
| **Home visits** (`(tabs)/visits`, `visit-form`) | Plan and complete home visits with GPS, mark complete | `POST/PUT /home-visits`, `PUT /home-visits/:id/complete` (offline-capable) |
| **Follow-ups** (`follow-ups`) | Plan follow-up visits for at-risk children | `POST/PUT /follow-ups` (offline-capable) |
| **Child detail** (`child-detail`) | View immunization card, caregiver contact, given + due doses; jump to record/follow-up | `GET /immunization-card/:childId` |
| **My Assignments / My Kebeles** | View assigned kebeles and caregivers | `GET /profiles/me/kebele-assignments`, `/profiles/me/caregiver-assignments` |
| **Activity Log** | Review their own recent actions | `GET /profiles/me/activity-log` |
| **Alerts** (`(tabs)/alerts`) | Notifications, with realtime `notification.new` via SSE | `GET /notifications`, `/unread-count`, `PUT /:id/read` |
| **Profile** | Edit profile, change password | `GET/PUT /profiles/me` |

### 5.3 The HEW journey

```
Login → role router → (hew)
  → Dashboard (zero-dose & reminder KPIs for my kebele)
  → Children (my kebele's children)
      → Register a new child  ──► offline queue ──► POST /children
      → Record a vaccination  ──► offline queue ──► POST /children/:id/vaccine-records
      → Plan follow-up / home visit ──► offline queue
  → Visits (complete scheduled home visits, GPS-stamped)
  → Alerts (push + in-app reminders)
```

Everything a HEW creates in the field is written through the **offline write path**
(§9): it gets a `local_` ID, enqueues, and syncs when back online.

---

## 6. CAREGIVER — Full Flow (Mobile App)

Caregivers are routed into the `(caregiver)` group. After first login they go through a one-time **caregiver onboarding** (household location on a map → emergency contact → optional photo) before reaching the main tabs.

### 6.1 Caregiver features, screen by screen

| Screen | What the caregiver does | Backend APIs used |
|--------|-------------------------|-------------------|
| **Home** (`(caregiver)/(tabs)/index`) | Greeting, next upcoming vaccine, progress ring, quick actions | `GET /children`, `/children/:id`, `/schedules/compute` |
| **Children** (`(tabs)/children`) | List their children, add a child | `GET /children/me`, `POST /children` |
| **Add child** (`add-child`) | Register a child (location auto-filled from caregiver profile) | `POST /children` + `POST /children/:id/photo` |
| **Schedule** (`(tabs)/schedule`) | View the computed immunization schedule with status (given/due/upcoming/overdue) | `GET /schedules/compute?child_id=` |
| **Immunization card** (`immunization-card/[childId]`) | Digital card with completion ring; share as PNG; live updates over SSE | `GET /immunization-card/:childId` |
| **Digital cards** (`shared/digital-cards`) | All children's cards, expandable | `GET /children/me` + per-child card |
| **Education** (`(tabs)/education`) | Read health content targeted at caregivers | `GET /educational-content?audience=caregiver,all`, `POST /:id/view` |
| **Find clinics** (`shared/find-clinics`, `clinic-details`) | Locate nearby clinics on a map | `GET /clinics/nearby`, `/clinics/:id` |
| **Notifications** (`shared/notifications`) | Vaccination reminders (push + in-app) | `GET /notifications`, `/unread-count` |
| **Feedback** (`shared/feedback-history`) | Submit and track community feedback | `POST /feedback`, `GET /feedback` |
| **Profile** (`(tabs)/profile`) | Edit profile, avatar, password, preferences | `GET/PUT /profiles/me`, `/profiles/avatar` |

### 6.2 The caregiver journey

```
Register (4-step wizard) → onboarding (household → emergency contact → photo)
  → Home (next due vaccine + progress)
  → Add my child  ──► POST /children
  → Schedule (computed due dates per vaccine)
  → Immunization Card (shareable digital card)
  → Receive reminders (push + in-app) as doses come due
  → Education (read content) / Find Clinics / Feedback
```

### 6.3 How caregivers get reminders

A backend **reminder worker** runs continuously (`backend/src/services/notifications/reminderWorker.ts`):

- **Hourly:** generates `upcoming` reminders (dose due within the next 7 days) and `missed` reminders (past the grace period).
- **Every 5 minutes:** processes due reminders — sends a **push notification** (Expo) + an **in-app notification** to the child's caregiver, then marks the reminder `sent`.

---

## 7. The Immunization Schedule Engine (the clinical core)

This is the heart of the product, so it deserves its own section.

- **Schedule rules** (`immunization_schedule_rules`) define, per vaccine + dose: `recommended_age_days`, `minimum_interval_days`, `grace_period_days`, `is_mandatory`. Admins manage these via `/schedules` (admin-only writes).
- **Computation** (`GET /schedules/compute?child_id=`, `schedules.service.ts:114`) is **on-the-fly, never persisted**:
  1. Compute the child's age in days from date of birth.
  2. Load every dose already recorded for the child.
  3. For each rule: `due_date = DOB + recommended_age_days`.
  4. Status: `given` (record exists) → `due` (age ≥ recommended age) → `upcoming` (not yet).
  5. `overdue = (status == due) AND age > recommended_age + grace_period`.

The same logic underpins the **immunization card** (`/immunization-card/:childId`),
**reminders** (the worker), and **analytics** (zero-dose / defaulters).

> ⚠️ Three independent code paths re-implement this schedule logic (schedule
> compute, immunization-card builder, reminders generator, analytics defaulters).
> They **don't agree** — see §10.2.

---

## 8. Realtime (SSE) — Intended vs. Actual

| Layer | Intended | Actual |
|-------|----------|--------|
| Backend | Emit domain events (`child.created`, `reminder.created`, `notification.new`, etc.) on `/events` | `emitEvent`/`broadcast` exist but have **zero callers**. Only the initial `connected` event + keepalive are ever sent. |
| Mobile | Subscribe via `react-native-sse`, invalidate caches on events | Fully wired and listening — but receives no domain events because the backend never emits them. |
| Web | Live dashboard updates | **No SSE at all.** Falls back to 60s polling for the notification badge only. |

**Net:** "realtime" is effectively non-functional today. The push-notification path
(reminders → Expo push) *does* work and is the real notification channel.

---

## 9. Offline-First & Sync (Mobile)

This is a **write-only** offline system. Reads require connectivity (with one exception: offline login rehydrates from a cached session).

### 9.1 Storage reality

- **No SQLite.** `expo-sqlite` is a dependency but **completely unused**. The documented `src/database` / `src/features` / `src/screens` folders **do not exist** — the AGENTS.md architecture is aspirational here.
- Persistence is **AsyncStorage** (sync queue, selected child, preferences) + **SecureStore** (tokens, cached credentials).
- There is **no offline read cache** — TanStack Query is in-memory with no persister.

### 9.2 The write/sync flow

```
HEW/caregiver creates data offline
  → assign local_<timestamp>_<rand> id
  → enqueue in vaxilink-sync-queue (AsyncStorage)
  → return optimistic value to the UI

When back online (reconnect / app launch / after each online write):
  → flushQueue(): group pending items by entity
  → single POST /sync { last_synced_at, changes: {children, vaccine_records, follow_ups, home_visits} }
  → backend processes in dependency order (children first), returns local_id → server_id mappings
  → reconcile(): server-wins, rewrite queued child refs with new ids, invalidate caches
  → mark completed; failed items roll back to pending with exponential backoff (max 5 retries)
```

### 9.3 Backend `/sync` conflict resolution

- **Last-Write-Wins** by `updated_at`. If the client omits `updated_at`, **the client always wins**.
- Vaccine records dedupe on the natural key `(child_id, vaccine_id, dose_number)`, not on id.
- Pull returns server rows changed since `last_synced_at`.

> ⚠️ The sync path has real robustness gaps (no per-item error report, dead delete
> path, global unscoped pull) — see §10.4.

---

## 10. Gaps, Logical Mismatches & Recommendations

This is the part to act on. Findings are ordered by severity. Each notes the
location and a recommended fix.

### 10.1 🔴 Critical — Security & Access Control

**G1. Anyone can self-register as `admin`.**
`POST /auth/register` accepts `role: "admin"` from an unauthenticated request and writes it verbatim (`auth.service.ts:108`). Any stranger can create an admin account and gain full control of every admin-only endpoint.
**Fix:** Reject `admin` (and ideally `hew`) from public registration. Provision admins via an authenticated admin-only endpoint or a seeded account; require verification for HEW `employeeCode`.

**G2. RLS is bypassed, but the API doesn't re-enforce ownership/kebele scoping.**
Because the backend uses the service-role key, the Postgres RLS policies protect *nothing* for API traffic. Yet several endpoints rely on that bypassed RLS for scoping:
- `GET /children`, `GET /children/:id`, `GET /schedules/compute`, `GET /children/:childId/vaccine-records`, and both `/immunization-card/:childId` endpoints are open to **any authenticated user** with no ownership/kebele check. **A caregiver can read any child's full record/card by guessing a UUID.**
- `PUT /children/:id` allows caregivers to update **any** child (only a partial ownership check exists in the controller).
- `POST /children/:id/photo` has no role or ownership check — anyone can overwrite any child's photo.
- A HEW can edit another HEW's profile, including `employee_code` (`PUT /hews/:profileId`).

**Fix:** Add explicit service-layer scoping (caregiver → own children; HEW → assigned kebeles) to every read/update, mirroring what `listMyChildren` already does. Don't rely on RLS while using the service-role client.

**G3. All `/analytics/*` endpoints are role-unrestricted (PII leak).**
Every analytics route is `authenticate`-only. A caregiver can pull org-wide coverage, the **defaulter list including caregiver names and phone numbers**, zero-dose PII, and the full area tree.
**Fix:** `requireRole("admin","hew")` on analytics, and scope HEW results to their area.

**G4. `GET /reminders`, `/follow-ups`, `/home-visits` (list & detail) are any-authed.**
A caregiver can enumerate every child's reminders, follow-ups, and home visits (including GPS coordinates and notes). Only `/reminders/my` is scoped.
**Fix:** Scope list/detail to ownership/kebele; restrict follow-ups/home-visits to `hew`/`admin`.

**G5. `POST /feedback/:id/attachments` is missing `requireRole` and has no owner check.**
Any authenticated user can attach files to any feedback item.
**Fix:** Add an owner-or-admin check.

**G6. Web auth is client-side only.**
No Next.js `middleware.ts`; tokens live in `localStorage` (XSS-exposed); dashboard routes briefly render before the redirect. Admin-only enforcement is purely client-side.
**Fix:** Add edge middleware to guard routes server-side; consider httpOnly cookie storage.

### 10.2 🟠 High — Clinical / Schedule Logic

**G7. `minimum_interval_days` is never applied.**
Dose spacing relative to previously administered doses is ignored everywhere. Due dates are derived purely from age, so "dose 2 must be ≥28 days after dose 1 was given" is never enforced — in computation, the card, or reminders.
**Fix:** Factor `minimum_interval_days` (relative to the prior dose's `administered_on`) into due-date computation.

**G8. Recording a vaccine has no clinical validation.**
`POST .../vaccine-records` accepts any `dose_number`, any `administered_on` (including future or pre-birth dates), and doses with no matching schedule rule. No check that dose N-1 exists before dose N.
**Fix:** Validate dose sequence, date sanity (≥ DOB, ≤ today), and existence of a schedule rule.

**G9. The schedule logic is duplicated and inconsistent.**
- `computeChildSchedule` computes `is_overdue`; the immunization-card builder **never flags overdue**.
- `completion_percentage` (card) counts off-schedule records and **can exceed 100%**.
- `daysToAgeLabel` mislabels ages (42 days shows "1 month" instead of "6 weeks").
**Fix:** Extract a single shared schedule engine used by compute, card, reminders, and analytics.

**G10. `fully_vaccinated` is a misnomer.**
In `getCoverage`, `fully_vaccinated = vaccinated_children = "has ≥1 dose."` Any dashboard reading it as "completed schedule" is wrong.
**Fix:** Compute true completion against mandatory rules, or rename the field.

### 10.3 🟠 High — Missing Admin Functionality (Web)

**G11. No User/HEW management UI exists at all.**
The single biggest missing admin feature. The backend (`/hews`, `/profiles`, `/auth/register`) and the web **services + hooks are fully built and typed** — but no page consumes them. Admins cannot list, create, edit, deactivate, or assign HEWs/users.
**Fix:** Build a User/HEW management module on top of the existing services.

**G12. No way to manage HEW assignments after registration (backend).**
A HEW is permanently tied to the single kebele chosen at signup. There is no endpoint to add/end a kebele assignment or reassign caregivers. Caregiver→HEW auto-linking only happens once, at caregiver registration — a HEW added to a kebele later is never linked to existing caregivers there.
**Fix:** Add assignment management endpoints + a reconciliation job.

**G13. Heatmap has no coordinates.**
`/analytics/heatmap` hardcodes `latitude/longitude = null`, and the web app never renders it anyway (it uses a static-geometry choropleth).
**Fix:** Return real kebele coordinates and wire up the heatmap, or drop the endpoint.

**G14. Fabricated / inconsistent dashboard metrics.**
- Dashboard stat-card deltas (`+4.2%`, etc.) are **hardcoded fake numbers** next to live values.
- When the API returns empty, the dashboard silently shows **fabricated demo data** (125,482 children, etc.) — an admin can't tell "no data" from real data.
- "Defaulters" is defined **three different ways** across pages (`pending_missed_reminders`, `total − vaccinated`, and `/analytics/defaulters`).
- The Settings page is largely mocked (login activity, system actions, 2FA, sessions are static fixtures).
**Fix:** Remove hardcoded deltas/fallbacks, use empty states, and standardize the defaulter definition.

### 10.4 🟡 Medium — Sync & Notifications

**G15. Sync silently drops data with no conflict reporting.**
LWW defaults to client-wins on missing `updated_at`; failed items are swallowed by empty catch blocks; `SyncResponse` has no per-item error/conflict report, so the client can't tell what was rejected. The `delete` action is **dead** (queue allows it, flush excludes it, `/sync` doesn't support it) — offline deletes sit forever.
**Fix:** Return per-item status from `/sync`; implement tombstone deletes; surface conflicts.

**G16. `/sync` pull is globally unscoped.**
`getServerChanges` returns **all** rows org-wide (no area/role filter), so any device pulls the entire organization's children/records — a privacy and payload concern.
**Fix:** Scope pull to the user's caregiver-children or HEW-kebele.

**G17. Reminders only reach caregivers.**
The worker sends solely to `child.caregiver_profile_id`. HEWs/admins never get due/missed alerts, and children with no caregiver get nothing yet the reminder is marked `sent` (silent non-delivery). No retry for `failed` reminders.
**Fix:** Notify the assigned HEW for unlinked/zero-dose children; add retry/backoff.

**G18. Feedback "pending" stat is effectively always 0.**
Submissions are created with `status: "new"`, but the stats query counts `status === "pending"`. New items are counted in neither pending nor resolved.
**Fix:** Align the status vocabulary — collapse `new`/`pending` or count both as open.

### 10.5 🟡 Medium — Data Integrity

**G19. `children.caregiver_profile_id` is unvalidated and immutable.**
On create it's never checked to reference a real caregiver, and `updateChild` excludes it — so a child can be linked to a nonexistent caregiver and **never reassigned** via the API.
**Fix:** Validate on create; allow controlled reassignment.

**G20. Inconsistent delete strategy.**
Children use soft delete (`is_active`), but households, vaccines (despite having `is_active`), caregiver_profiles, and hew_profiles are **hard-deleted** — which can orphan children/records via FK.
**Fix:** Standardize on soft delete for referenced entities.

**G21. `completeHomeVisit` wipes notes** when called without a body (`notes ?? null`). Persist existing notes unless explicitly changed.

**G22. Non-atomic content view counter** (read-then-write `+1`) loses increments under concurrency. Use an atomic DB increment/RPC.

### 10.6 🟢 Low — Polish & Drift

- **G23. Architecture drift:** AGENTS.md/CLAUDE.md document SQLite + `src/database`/`features`/`screens` that don't exist on mobile. Update the docs to match reality (AsyncStorage-based, write-only offline).
- **G24. Broad i18n gaps** on mobile: caregiver onboarding, child screens, clinics, and several labels are hardcoded English while the rest uses `t()`.
- **G25. Stubbed mobile features:** onboarding permission toggles don't request real OS permissions; `reset-password` hardcodes `accessToken: "temp-token"` (no deep-link handling); About/Support links are `#`; HEW assignment screens show raw UUID prefixes instead of resolved names.
- **G26. Dead/duplicate code:** `optionalAuth` middleware unused; `verifyAreaChain` duplicated in children & households services; analytics zero-dose uses an unbounded `IN (...)` exclusion list that won't scale; analytics cache is per-process and never invalidated on writes.
- **G27. `requireRole` is typed as `...string[]`** rather than the role union — a typo like `requireRole("hews")` compiles and silently denies everyone.
- **G28. "Forgot password?" on web login is a dead button** despite the service existing.

---

## 11. Quick Reference — Role × Capability Matrix

| Capability | Caregiver | HEW | Admin |
|------------|:---------:|:---:|:-----:|
| Register children | ✅ (own) | ✅ (kebele) | ✅ |
| Record vaccinations | ❌ | ✅ | ✅ |
| View immunization card / schedule | ✅ | ✅ | ✅ (data) |
| Receive vaccination reminders | ✅ | ❌* | ❌ |
| Plan follow-ups / home visits | ❌ | ✅ | ✅ |
| Offline field work | (writes) | ✅ (writes) | ❌ |
| Read educational content | ✅ | ✅ | ✅ |
| Author/publish educational content | ❌ | ❌ | ✅ |
| Submit feedback | ✅ | ✅ | ✅ |
| Moderate/escalate feedback | ❌ | ❌ | ✅ |
| Coverage / zero-dose / defaulter analytics | ⚠️ (over-exposed, G3) | ⚠️ | ✅ |
| Manage vaccines / schedule rules | ❌ | ❌ | ✅ |
| Manage users / HEW assignments | ❌ | ❌ | ❌ (UI missing, G11/G12) |

\* Recommended fix in G17 — HEWs should be alerted for unlinked/zero-dose children.

---

## 12. Summary

VaxiLink is a well-structured, role-aware immunization platform with a clean
backend module layout, a polished admin console, and a capable offline-first
mobile app. The **happy paths work**: caregivers track and get reminded, HEWs
register and record in the field with offline sync, admins monitor and moderate.

The work to prioritize, in order:

1. **Close the auth/access holes** — block admin self-registration (G1), enforce ownership/kebele scoping in the service layer since RLS is bypassed (G2–G5), and add web route middleware (G6).
2. **Unify and correct the schedule engine** — apply `minimum_interval_days`, validate recordings, and make one shared engine so the card, reminders, and analytics agree (G7–G10).
3. **Build the missing admin user/HEW management** and assignment lifecycle (G11–G12).
4. **Harden sync** — per-item error reporting, scoped pull, real deletes, broader reminder delivery (G15–G18).
5. **Clean up integrity and drift** — consistent soft deletes, validated/mutable caregiver links, and updated architecture docs (G19–G28).
