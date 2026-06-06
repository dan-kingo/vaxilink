# VaxiLink Mobile App — Implementation Plan

## Scope

This document defines the build order for the **mobile app** (React Native / Expo). The mobile app is the primary product — it owns all offline-first field workflows for HEWs and caregivers. Build vertically (schema → API → state → UI → offline → sync) and keep changes small and testable.

Refer to `AGENTS.md` for architecture rules, `backend/BACKEND_IMPLEMENTATION_PLAN.md` for backend phasing, and `backend/docs/openapi.yaml` for the full API surface.

---

## Phase 0: Mobile Foundation

### Goal
Create shared frontend infrastructure before building any screens.

### Steps
1. Set up Expo project with TypeScript, NativeWind, Expo Router, Zustand, TanStack Query.
2. Create app shell, navigation structure, layout primitives, theme tokens, and global state providers.
3. Add typed API client with auth header injection, token refresh handling, error normalization, and multipart upload support.
4. Add session/secure storage (Expo Secure Store + AsyncStorage), token persistence, and startup bootstrapping.
5. Add network status detection, optimistic queue state, and offline indicators.
6. Add reusable form system (React Hook Form + Zod), validation layer, and empty/loading/error states.
7. Add reusable area selector pattern for region, zone, woreda, and kebele.
8. Add image picker / camera helper for child and avatar photos.
9. Add SSE event subscription support for real-time updates.

### APIs used in this phase
- `GET /health`
- `GET /metrics`
- `POST /auth/refresh`
- `GET /events`

### Acceptance criteria
- App starts with session restoration.
- Token refresh works on app start and after auth expiry.
- API failures are normalized into a single frontend error model.
- Offline state is visible and does not block navigation.

---

## Phase 1: Authentication and Session

### Goal
Get users into the app reliably and preserve session state.

### Steps
1. Build login, registration, forgot-password, and reset-password screens.
2. Add role-aware routing after login (caregiver vs HEW vs admin).
3. Store access token, refresh token, and profile snapshot in Secure Store.
4. Fetch and cache the signed-in profile immediately after authentication.
5. Add logout with local session cleanup.
6. Add password reset flow and re-auth guards for protected routes.

### APIs used in this phase
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /profiles/me`

### Acceptance criteria
- A user can register, log in, refresh the session, and log out.
- Unauthorized users cannot access protected screens.
- Profile data is loaded once auth succeeds.

---

## Phase 2: Profile Setup and Identity

### Goal
Let the signed-in user complete their profile and identity setup.

### Steps
1. Build the profile overview screen.
2. Build profile edit and avatar upload flows.
3. Show avatar previews and upload progress.
4. Keep profile completion separate from main data-entry flows.

### APIs used in this phase
- `GET /profiles/me`
- `PUT /profiles/me`
- `POST /profiles/avatar`

### Acceptance criteria
- Users can update their own profile and avatar.
- Profile state refreshes cleanly after edit.

---

## Phase 3: Geography and Area Selection

### Goal
Make all area-bound workflows consistent with a reusable hierarchy pattern.

### Steps
1. Build reusable region, zone, woreda, and kebele selection components.
2. Cache the area hierarchy locally (SQLite) for fast offline re-use.
3. Ensure all create/edit forms use the same hierarchy controls.
4. Drive home, child, household, clinic, and filter screens from the same selectors.

### APIs used in this phase
- `GET /locations/regions`
- `GET /locations/zones`
- `GET /locations/woredas`
- `GET /locations/kebeles`
- `GET /analytics/area-tree`

### Acceptance criteria
- The same selectors work across all forms and filters.
- Area hierarchy is available offline after first load.
- Area-based filtering is deterministic and reusable.

---

## Phase 4: Households, Caregivers, and HEWs

### Goal
Build the core people-management screens that sit upstream of children and vaccination data.

### Steps
1. Build household list, detail, create, edit, and delete screens.
2. Build caregiver list and profile screens.
3. Build HEW list, profile, assignment, and area coverage screens.
4. Show household members and relationship context on detail pages.
5. Keep assignment views read-only unless the role explicitly allows editing.

### APIs used in this phase
- `POST /households`
- `GET /households`
- `GET /households/{id}`
- `PUT /households/{id}`
- `DELETE /households/{id}`
- `GET /caregivers`
- `GET /caregivers/{profileId}`
- `PUT /caregivers/{profileId}`
- `DELETE /caregivers/{profileId}`
- `GET /hews`
- `GET /hews/{profileId}`
- `PUT /hews/{profileId}`
- `DELETE /hews/{profileId}`
- `GET /hews/{profileId}/kebele-assignments`
- `GET /hews/{profileId}/caregiver-assignments`

### Acceptance criteria
- The user can browse and manage households and caregiver records.
- HEW assignment data is visible from the mobile app.
- Area-bound filtering works consistently with location selectors.

---

## Phase 5: Clinics, Vaccines, and Schedule Rules

### Goal
Prepare the catalog data needed for child registration and vaccination work.

### Steps
1. Build clinic list, detail, and nearby-clinic discovery (GPS-based).
2. Add vaccine catalog browsing.
3. Add schedule computation preview for a child before or after registration.

### APIs used in this phase
- `GET /clinics/nearby`
- `GET /clinics`
- `GET /clinics/{id}`
- `GET /vaccines`
- `GET /vaccines/{id}`
- `GET /schedules`
- `GET /schedules/compute`
- `GET /schedules/{id}`

### Acceptance criteria
- Clinics and vaccines can be browsed.
- Schedule rules can be computed for a child (given/due/upcoming doses).
- Nearby clinics appear on a location-aware screen.

---

## Phase 6: Child Registration and Photo Upload

### Goal
Ship the first truly core field workflow — the primary reason HEWs use the app.

### Steps
1. Build the child registration form with full validation.
2. Add local draft saving so incomplete forms survive app interruptions.
3. Add photo capture/upload with preview and retry.
4. Add child list, detail, update, and soft-delete flows.
5. Add filters by caregiver and geography.
6. Attach household, caregiver, and location context to the child form.

### APIs used in this phase
- `GET /children`
- `POST /children`
- `GET /children/{id}`
- `PUT /children/{id}`
- `DELETE /children/{id}`
- `POST /children/{id}/photo`

### Acceptance criteria
- A child can be created end to end.
- Photo upload works from the device camera/gallery.
- Child records can be edited and deactivated safely.

---

## Phase 7: Vaccination Records and Immunization Card

### Goal
Make vaccination capture and review usable offline and online.

### Steps
1. Build child vaccination history screens.
2. Add record vaccination action from the child detail page.
3. Show due, given, and missed dose states from computed schedules.
4. Add immunization card view and PDF download actions.
5. Add duplicate-record warning handling.
6. Ensure the UI can show local pending records before sync completes.

### APIs used in this phase
- `GET /children/{childId}/vaccine-records`
- `POST /children/{childId}/vaccine-records`
- `GET /immunization-card/{childId}`
- `GET /immunization-card/{childId}/download`
- `GET /schedules/compute`

### Acceptance criteria
- Vaccination records can be created and reviewed per child.
- Immunization card data can be viewed and downloaded as PDF.
- The UI handles duplicate and pending record states cleanly.

---

## Phase 8: Offline Sync

### Goal
Make the app reliable in poor connectivity — the most critical non-functional requirement.

### Steps
1. Set up SQLite local database mirroring server schema for children, vaccines, schedules, records, and clinics.
2. Add an offline queue for every create, update, delete, and upload action.
3. Persist pending operations locally with retry metadata and local IDs.
4. Rehydrate the queue on app launch.
5. Sync when connectivity returns or on explicit user action.
6. Show sync progress, conflict results, and failed operation retries.
7. Block unsafe destructive actions until conflict resolution is defined.
8. Keep unsynced records visible in the UI with pending indicators.

### APIs used in this phase
- `POST /sync`
- `GET /events`

### Acceptance criteria
- Offline changes are queued, retained, retried, and reconciled safely.
- The user always knows whether local data is pending or synced.
- Sync failures are recoverable without data loss.

---

## Phase 9: Reminders, Notifications, and Realtime Updates

### Goal
Keep users informed without breaking the offline model.

### Steps
1. Build reminder list, detail, create, update, and delete views.
2. Build notification inbox, unread counter, and mark-read actions.
3. Register and unregister push tokens (Expo Notifications) at login/logout and on device changes.
4. Subscribe to SSE events and merge them into local state.
5. Reflect push, in-app, and realtime events in a single notification model.

### APIs used in this phase
- `GET /reminders`
- `POST /reminders`
- `GET /reminders/{id}`
- `PUT /reminders/{id}`
- `DELETE /reminders/{id}`
- `GET /notifications`
- `GET /notifications/unread-count`
- `PUT /notifications/read-all`
- `PUT /notifications/{id}/read`
- `POST /notifications/push-token`
- `DELETE /notifications/push-token`
- `GET /events`

### Acceptance criteria
- Reminder and notification workflows are complete.
- SSE updates can refresh the UI without manual reloads.
- Push token registration survives login/logout cycles.

---

## Phase 10: Follow-ups and Home Visits

### Goal
Support HEW field workflow after the core registration and vaccination features are stable.

### Steps
1. Build follow-up list, detail, create, update, and delete screens.
2. Build home visit planning and completion screens.
3. Connect follow-ups and home visits to child detail pages and area filters.
4. Show status timelines for planned, completed, missed, and cancelled items.
5. Allow HEWs to work from cached local lists and reconcile later via sync.

### APIs used in this phase
- `GET /follow-ups`
- `POST /follow-ups`
- `GET /follow-ups/{id}`
- `PUT /follow-ups/{id}`
- `DELETE /follow-ups/{id}`
- `GET /home-visits`
- `POST /home-visits`
- `GET /home-visits/{id}`
- `PUT /home-visits/{id}`
- `DELETE /home-visits/{id}`
- `PUT /home-visits/{id}/complete`

### Acceptance criteria
- Follow-up and home-visit tracking works end to end.
- Completed visits can be marked and reviewed.
- The workflows remain usable offline.

---

## Phase 11: Educational Content

### Goal
Provide caregivers and HEWs access to published educational materials.

### Steps
1. Build educational content list and detail screens.
2. Filter content by audience (caregiver, hew, all).
3. Show only published content to end users.

### APIs used in this phase
- `GET /educational-content`
- `GET /educational-content/{id}`

### Acceptance criteria
- Published educational content is viewable on mobile.
- Content is filtered by the intended audience.

---

## Phase 12: Feedback

### Goal
Let caregivers and HEWs submit feedback from the mobile app.

### Steps
1. Build feedback submission screen with category selection.
2. Show user's own feedback history with status.

### APIs used in this phase
- `POST /feedback`
- `GET /feedback`

### Acceptance criteria
- Feedback can be submitted from the mobile app.
- Users can see the status of their submitted feedback.

---

## Full API Inventory (Mobile)

Every API the mobile app can call. Grouped by domain.

### Health and diagnostics
- `GET /health`
- `GET /metrics`

### Authentication
- `POST /auth/register`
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

### Profiles
- `GET /profiles/me`
- `PUT /profiles/me`
- `POST /profiles/avatar`

### Households
- `POST /households`
- `GET /households`
- `GET /households/{id}`
- `PUT /households/{id}`
- `DELETE /households/{id}`

### Caregivers
- `GET /caregivers`
- `GET /caregivers/{profileId}`
- `PUT /caregivers/{profileId}`
- `DELETE /caregivers/{profileId}`

### HEWs
- `GET /hews`
- `GET /hews/{profileId}`
- `PUT /hews/{profileId}`
- `DELETE /hews/{profileId}`
- `GET /hews/{profileId}/kebele-assignments`
- `GET /hews/{profileId}/caregiver-assignments`

### Clinics
- `GET /clinics/nearby`
- `GET /clinics`
- `GET /clinics/{id}`

### Vaccines and schedules
- `GET /vaccines`
- `GET /vaccines/{id}`
- `GET /schedules`
- `GET /schedules/compute`
- `GET /schedules/{id}`

### Children and records
- `GET /children`
- `POST /children`
- `GET /children/{id}`
- `PUT /children/{id}`
- `DELETE /children/{id}`
- `POST /children/{id}/photo`
- `GET /children/{childId}/vaccine-records`
- `POST /children/{childId}/vaccine-records`

### Reminders
- `GET /reminders`
- `POST /reminders`
- `GET /reminders/{id}`
- `PUT /reminders/{id}`
- `DELETE /reminders/{id}`

### Follow-ups
- `GET /follow-ups`
- `POST /follow-ups`
- `GET /follow-ups/{id}`
- `PUT /follow-ups/{id}`
- `DELETE /follow-ups/{id}`

### Notifications and push
- `GET /notifications`
- `GET /notifications/unread-count`
- `PUT /notifications/read-all`
- `PUT /notifications/{id}/read`
- `POST /notifications/push-token`
- `DELETE /notifications/push-token`

### Sync and realtime
- `POST /sync`
- `GET /events`

### Analytics (limited read-only views)
- `GET /analytics/area-tree`

### Educational content (read-only)
- `GET /educational-content`
- `GET /educational-content/{id}`

### Feedback (submit and view own)
- `POST /feedback`
- `GET /feedback`

### Home visits and cards
- `GET /home-visits`
- `POST /home-visits`
- `GET /home-visits/{id}`
- `PUT /home-visits/{id}`
- `DELETE /home-visits/{id}`
- `PUT /home-visits/{id}/complete`
- `GET /immunization-card/{childId}`
- `GET /immunization-card/{childId}/download`

---

## Delivery Order Summary

| Priority | Phase | Why |
|---|---|---|
| 1 | Foundation + API client | Prerequisite for everything |
| 2 | Auth + session | User must log in first |
| 3 | Profile setup | Identity before data |
| 4 | Area selectors | All forms depend on this |
| 5 | Households, caregivers, HEWs | Upstream of children |
| 6 | Clinics, vaccines, schedules | Catalog data for vaccination |
| 7 | Child registration + photo | Core field workflow |
| 8 | Vaccine records + card | Primary data entry |
| 9 | Offline sync | Critical for field use |
| 10 | Reminders, notifications, SSE | Keep users informed |
| 11 | Follow-ups + home visits | HEW field tools |
| 12 | Educational content | Caregiver education |
| 13 | Feedback | Community input |

---

## Key Principles

- **Offline-first:** Every write flow must work without internet from day one. Design for sync from the start, not as an afterthought.
- **Mobile-first:** The mobile app is the primary product. Web is for administration only.
- **Low-end devices:** Optimize for low-end Android devices, poor connectivity, and limited storage.
- **Healthcare reliability:** Never risk data loss. Validate everything. Handle retries safely.
- **Incremental builds:** Ship each phase vertically — schema → API → state → UI → offline → sync.
