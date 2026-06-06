# VaxiLink Web Dashboard — Implementation Plan

## Scope

This document defines the build order for the **web dashboard** (Next.js / App Router). The web app is the secondary product — it serves health administrators with analytics, reporting, content management, and moderation tools. Build vertically (schema → API → state → UI) and keep changes small and testable.

Refer to `AGENTS.md` for architecture rules, `backend/BACKEND_IMPLEMENTATION_PLAN.md` for backend phasing, and `backend/docs/openapi.yaml` for the full API surface.

> **Note:** The mobile app owns all offline-first field workflows. The web dashboard is read-heavy and admin-only. Do not duplicate offline or field-entry patterns here.

---

## Phase 0: Web Foundation

### Goal
Create shared dashboard infrastructure before building screens.

### Steps
1. Set up Next.js project with TypeScript, TailwindCSS, ShadCN UI, Zustand, TanStack Query.
2. Create app shell, admin layout, sidebar navigation, theme tokens, and global state providers.
3. Add typed API client with auth header injection, token refresh handling, error normalization, and multipart upload support.
4. Add session storage, token persistence, and startup bootstrapping.
5. Add network status detection and offline-aware indicators.
6. Add reusable form system (React Hook Form + Zod), validation layer, and empty/loading/error/skeleton states.
7. Add reusable area selector pattern for region, zone, woreda, and kebele.
8. Add SSE event subscription support for real-time dashboard updates.

### APIs used in this phase
- `GET /health`
- `GET /metrics`
- `POST /auth/refresh`
- `GET /events`

### Acceptance criteria
- Dashboard starts with session restoration.
- Token refresh works on page load and after auth expiry.
- API failures are normalized into a single frontend error model.

---

## Phase 1: Authentication and Session

### Goal
Get administrators into the dashboard reliably.

### Steps
1. Build login screen (admin-oriented, no self-registration in dashboard — admins are created via backend).
2. Add role-aware routing after login.
3. Store access token, refresh token, and profile snapshot.
4. Fetch and cache the signed-in profile immediately after authentication.
5. Add logout with local session cleanup.

### APIs used in this phase
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /profiles/me`

### Acceptance criteria
- Admins can log in, refresh the session, and log out.
- Unauthorized users cannot access protected routes.
- Profile data is loaded once auth succeeds.

---

## Phase 2: Profile and Admin User Management

### Goal
Let admins manage their own profile and browse/manage all platform users.

### Steps
1. Build profile overview and edit screen.
2. Build admin profile browsing (list, search, filter by role, status).
3. Build profile detail view, role update, and deactivate flows.
4. Add avatar upload for admin profile.

### APIs used in this phase
- `GET /profiles/me`
- `PUT /profiles/me`
- `POST /profiles/avatar`
- `GET /profiles`
- `GET /profiles/{id}`
- `PATCH /profiles/{id}`
- `DELETE /profiles/{id}`

### Acceptance criteria
- Admins can update their own profile and avatar.
- Admins can list, inspect, update roles, and deactivate any user profile.
- Profile state refreshes cleanly after edit.

---

## Phase 3: Geography and Area Selection

### Goal
Make all area-bound filters and workflows consistent.

### Steps
1. Build reusable region, zone, woreda, and kebele selection components.
2. Cache the area hierarchy for fast re-use during sessions.
3. Ensure all analytics filters, data tables, and management screens use the same hierarchy controls.
4. Add area-tree navigation for drill-down reporting.

### APIs used in this phase
- `GET /locations/regions`
- `GET /locations/zones`
- `GET /locations/woredas`
- `GET /locations/kebeles`
- `GET /analytics/area-tree`

### Acceptance criteria
- The same selectors work across all analytics filters and management screens.
- Area-based filtering is deterministic and reusable.

---

## Phase 4: Households, Caregivers, and HEWs (Admin Views)

### Goal
Provide admin read/browse access to people records with area-based filtering.

### Steps
1. Build household list, detail, and edit screens for admin management.
2. Build caregiver list and profile screens (read/admin-browse).
3. Build HEW list, profile, and assignment views.
4. Show household members and relationship context on detail pages.

### APIs used in this phase
- `GET /households`
- `GET /households/{id}`
- `PUT /households/{id}`
- `DELETE /households/{id}`
- `GET /caregivers`
- `GET /caregivers/{profileId}`
- `GET /hews`
- `GET /hews/{profileId}`
- `GET /hews/{profileId}/kebele-assignments`
- `GET /hews/{profileId}/caregiver-assignments`

### Acceptance criteria
- Admins can browse and manage household records.
- Caregiver and HEW data is visible with assignment context.
- Area-bound filtering works consistently with location selectors.

---

## Phase 5: Clinics, Vaccines, and Schedule Rules (Admin Management)

### Goal
Provide full CRUD for catalog data that powers the mobile app.

### Steps
1. Build clinic list, detail, create, edit, and delete screens.
2. Add CSV bulk import flow for clinics.
3. Build vaccine catalog full CRUD screens.
4. Build immunization schedule rule management screens.
5. Add schedule computation preview for testing.

### APIs used in this phase
- `GET /clinics`
- `POST /clinics`
- `POST /clinics/upload-csv`
- `GET /clinics/{id}`
- `PUT /clinics/{id}`
- `DELETE /clinics/{id}`
- `GET /vaccines`
- `POST /vaccines`
- `GET /vaccines/{id}`
- `PUT /vaccines/{id}`
- `DELETE /vaccines/{id}`
- `GET /schedules`
- `POST /schedules`
- `GET /schedules/compute`
- `GET /schedules/{id}`
- `PUT /schedules/{id}`
- `DELETE /schedules/{id}`

### Acceptance criteria
- Clinics can be created, imported via CSV, edited, and deleted.
- Vaccines can be fully managed.
- Schedule rules can be created, edited, and tested via computation preview.

---

## Phase 6: Child and Vaccination Record Views (Admin Read)

### Goal
Provide admin visibility into child registrations and vaccination records.

### Steps
1. Build child list with filters by caregiver, geography, and status.
2. Build child detail view showing full profile, photo, and vaccination history.
3. Build vaccination record listing per child.
4. Add immunization card view and download.

### APIs used in this phase
- `GET /children`
- `GET /children/{id}`
- `GET /children/{childId}/vaccine-records`
- `GET /immunization-card/{childId}`
- `GET /immunization-card/{childId}/download`
- `GET /schedules/compute`

### Acceptance criteria
- Admin can browse and inspect children by geography and caregiver.
- Vaccination history and immunization card are viewable and downloadable.

---

## Phase 7: Analytics and Dashboard Views

### Goal
Build the primary admin feature — operational analytics and reporting.

### Steps
1. Build dashboard overview with summary widgets (total children, coverage %, zero-dose count, defaulter count).
2. Build coverage charts by geographic level (region/zone/woreda/kebele) using Recharts.
3. Build zero-dose children list with filters and export hooks.
4. Build defaulter children list with filters and export hooks.
5. Build heatmap visualization for zero-dose rates by kebele.
6. Add area-tree navigation to drive drill-down reporting.
7. Add SSE-based live refreshes for dashboard widgets.

### APIs used in this phase
- `GET /analytics/overview`
- `GET /analytics/coverage`
- `GET /analytics/zero-dose`
- `GET /analytics/defaulters`
- `GET /analytics/area-tree`
- `GET /analytics/heatmap`
- `GET /events`

### Acceptance criteria
- Coverage and operational metrics render correctly with charts.
- Drill-down by geography is consistent across charts and lists.
- Zero-dose and defaulter views are filterable, paginated, and exportable.
- Heatmap renders with correct zero-dose rates by kebele.

---

## Phase 8: Educational Content Management

### Goal
Support caregiver education through full content lifecycle management.

### Steps
1. Build educational content list with status and audience filters.
2. Build content create/edit form with rich text or markdown.
3. Build content detail/preview screen.
4. Add publish/unpublish toggle.
5. Add content delete flow.

### APIs used in this phase
- `GET /educational-content`
- `POST /educational-content`
- `GET /educational-content/{id}`
- `PUT /educational-content/{id}`
- `DELETE /educational-content/{id}`
- `PUT /educational-content/{id}/publish`
- `PUT /educational-content/{id}/unpublish`

### Acceptance criteria
- Content can be created, previewed, edited, published, unpublished, and deleted.
- Published vs draft content is clearly separated in the UI.
- Audience targeting (caregiver, hew, all) is configurable.

---

## Phase 9: Feedback Moderation

### Goal
Let admins review, triage, and resolve community feedback.

### Steps
1. Build feedback list with status and category filters.
2. Build feedback detail view.
3. Add resolve and dismiss actions.
4. Add feedback delete flow.

### APIs used in this phase
- `GET /feedback`
- `GET /feedback/{id}`
- `PUT /feedback/{id}/resolve`
- `DELETE /feedback/{id}`

### Acceptance criteria
- Feedback can be browsed, inspected, resolved, and deleted.
- Status transitions are reflected in the list immediately.

---

## Phase 10: Dashboard Hardening and Admin Polish

### Goal
Finish the admin experience with role guards, performance, and UX polish.

### Steps
1. Wire admin navigation around analytics and management sections with role-based guards.
2. Add advanced filtering, table virtualization, and CSV export for data tables.
3. Add loading skeletons, permission-denied states, and empty states everywhere.
4. Add SSE-based auto-refresh for dashboard widgets and list views.
5. Add error boundaries and fallback UI for each major section.

### APIs used in this phase
- All analytics endpoints (see Phase 7)
- All admin management endpoints (see Phases 2-6)
- `GET /events`

### Acceptance criteria
- Admin views are role-protected — non-admin roles see only what they need.
- Dashboard data refreshes without page reloads where possible.
- Bulk and maintenance screens are usable without affecting core mobile flows.
- All states (loading, empty, error, permission denied) are handled gracefully.

---

## Full API Inventory (Web Dashboard)

Every API the web dashboard can call. Grouped by domain.

### Health and diagnostics
- `GET /health`
- `GET /metrics`

### Authentication
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`

### Locations and area hierarchy
- `GET /locations/regions`
- `GET /locations/zones`
- `GET /locations/woredas`
- `GET /locations/kebeles`

### Profiles (own + admin management)
- `GET /profiles/me`
- `PUT /profiles/me`
- `POST /profiles/avatar`
- `GET /profiles`
- `GET /profiles/{id}`
- `PATCH /profiles/{id}`
- `DELETE /profiles/{id}`

### Households (admin CRUD)
- `GET /households`
- `GET /households/{id}`
- `PUT /households/{id}`
- `DELETE /households/{id}`

### Caregivers (admin browse)
- `GET /caregivers`
- `GET /caregivers/{profileId}`

### HEWs (admin browse)
- `GET /hews`
- `GET /hews/{profileId}`
- `GET /hews/{profileId}/kebele-assignments`
- `GET /hews/{profileId}/caregiver-assignments`

### Clinics (admin full CRUD)
- `GET /clinics`
- `POST /clinics`
- `POST /clinics/upload-csv`
- `GET /clinics/{id}`
- `PUT /clinics/{id}`
- `DELETE /clinics/{id}`

### Vaccines and schedules (admin full CRUD)
- `GET /vaccines`
- `POST /vaccines`
- `GET /vaccines/{id}`
- `PUT /vaccines/{id}`
- `DELETE /vaccines/{id}`
- `GET /schedules`
- `POST /schedules`
- `GET /schedules/compute`
- `GET /schedules/{id}`
- `PUT /schedules/{id}`
- `DELETE /schedules/{id}`

### Children (admin read-only)
- `GET /children`
- `GET /children/{id}`
- `GET /children/{childId}/vaccine-records`
- `GET /immunization-card/{childId}`
- `GET /immunization-card/{childId}/download`
- `GET /schedules/compute`

### Notifications (admin management)
- `GET /notifications`
- `GET /notifications/unread-count`
- `PUT /notifications/read-all`
- `PUT /notifications/{id}/read`

### Analytics (primary web feature)
- `GET /analytics/overview`
- `GET /analytics/coverage`
- `GET /analytics/zero-dose`
- `GET /analytics/defaulters`
- `GET /analytics/area-tree`
- `GET /analytics/heatmap`

### Educational content (admin full CRUD)
- `GET /educational-content`
- `POST /educational-content`
- `GET /educational-content/{id}`
- `PUT /educational-content/{id}`
- `DELETE /educational-content/{id}`
- `PUT /educational-content/{id}/publish`
- `PUT /educational-content/{id}/unpublish`

### Feedback moderation
- `GET /feedback`
- `GET /feedback/{id}`
- `PUT /feedback/{id}/resolve`
- `DELETE /feedback/{id}`

### Realtime
- `GET /events`

---

## Delivery Order Summary

| Priority | Phase | Why |
|---|---|---|
| 1 | Foundation + API client | Prerequisite for everything |
| 2 | Auth + session | Admin must log in first |
| 3 | Profile + admin user mgmt | Identity + user management |
| 4 | Area selectors | All filters depend on this |
| 5 | Households, caregivers, HEWs (read) | People data visibility |
| 6 | Clinics, vaccines, schedules (CRUD) | Catalog management |
| 7 | Children + records (read) | Child data visibility |
| 8 | Analytics + dashboards | Primary admin feature |
| 9 | Educational content mgmt | Content lifecycle |
| 10 | Feedback moderation | Community management |
| 11 | Dashboard hardening + admin polish | UX, guards, performance |

---

## Key Principles

- **Admin-only:** The web dashboard is for administrators. Field workflows belong in the mobile app.
- **Read-heavy:** Most web views are read-only data browsing. Writes are for catalog management and content.
- **Analytics-first:** Dashboards, charts, heatmaps, and lists are the primary value of the web app.
- **Reuse mobile contracts:** Share the same API client types, Zod schemas, and validation models so behavior stays aligned with the mobile app.
- **Role-guarded:** Every section must check admin permissions. Non-admin roles should see limited or no admin tools.
- **Performance:** Optimize dashboard queries, use table virtualization for large lists, and cache area hierarchy aggressively.
