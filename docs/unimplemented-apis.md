# Unimplemented API Clients (Mobile)

> Audit of backend endpoints that lack a corresponding mobile API client.
> Grouped by role relevance. Backend has **116 endpoints** across **21 modules**.
> Mobile currently has **41 API functions** across **15 files**.

---

## Legend

| Status | Meaning |
|--------|---------|
| ❌ Missing | No mobile API function exists |
| ⚠️ Broken | Mobile function exists but calls non-existent backend route |
| 🔶 Partial | Only some endpoints of the module are implemented |
| ✅ Done | Fully implemented on mobile |

---

## Caregiver-Relevant APIs

Endpoints a caregiver needs in their app. All are `authenticated` with no role restriction (or explicitly allow `caregiver`).

### Children — 🔶 Partial (only `GET /children/me` done)

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/children` | any auth | ❌ Missing |
| `GET` | `/children/:id` | any auth | ❌ Missing |
| `POST` | `/children` | caregiver, hew, admin | ❌ Missing |
| `POST` | `/children/:id/photo` | any auth | ❌ Missing |

### Vaccine Records — ❌ Missing

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/children/:childId/vaccine-records` | any auth | ❌ Missing |

### Vaccines Catalog — ❌ Missing

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/vaccines` | any auth | ❌ Missing |
| `GET` | `/vaccines/:id` | any auth | ❌ Missing |

### Schedules — ❌ Missing

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/schedules/compute` | any auth | ❌ Missing |
| `GET` | `/schedules` | any auth | ❌ Missing |
| `GET` | `/schedules/:id` | any auth | ❌ Missing |

### Immunization Card — 🔶 Partial (only `GET` card done)

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/immunization-card/:childId/download` | any auth | ❌ Missing |

### Follow-ups — ❌ Missing

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/follow-ups` | any auth | ❌ Missing |
| `GET` | `/follow-ups/:id` | any auth | ❌ Missing |

### Home Visits — ❌ Missing

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/home-visits` | any auth | ❌ Missing |
| `GET` | `/home-visits/:id` | any auth | ❌ Missing |

### Notifications — 🔶 Partial (missing push token endpoints)

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `POST` | `/notifications/push-token` | any auth | ❌ Missing |
| `DELETE` | `/notifications/push-token` | any auth | ❌ Missing |

### Profile — 🔶 Partial (missing avatar upload)

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `POST` | `/profiles/avatar` | any auth | ❌ Missing |

### Auth — 🔶 Partial (`changePassword` not exported)

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `POST` | `/auth/change-password` | any auth | ⚠️ Exists in `auth.ts` but **NOT exported** from `index.ts` |

### Sync — ❌ Missing

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `POST` | `/sync` | any auth | ❌ Missing |

### SSE (Realtime) — ❌ Missing

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/events` | any auth | ❌ Missing |

---

## HEW-Relevant APIs

Endpoints an HEW needs in their app (beyond caregiver endpoints above).

### Households — ❌ Missing (full module)

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `POST` | `/households` | hew, admin | ❌ Missing |
| `GET` | `/households` | hew, admin | ❌ Missing |
| `GET` | `/households/:id` | hew, admin | ❌ Missing |
| `PUT` | `/households/:id` | hew, admin | ❌ Missing |
| `DELETE` | `/households/:id` | hew, admin | ❌ Missing |

### Caregivers (HEW Management) — ❌ Missing (full module)

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/caregivers` | hew, admin | ❌ Missing |
| `GET` | `/caregivers/:profileId` | hew, admin | ❌ Missing |
| `PUT` | `/caregivers/:profileId` | hew, admin | ❌ Missing |

### HEWs (Self/Peer Management) — ❌ Missing (full module)

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/hews/:profileId` | hew, admin | ❌ Missing |
| `PUT` | `/hews/:profileId` | hew, admin | ❌ Missing |
| `GET` | `/hews/:profileId/kebele-assignments` | hew, admin | ❌ Missing |
| `GET` | `/hews/:profileId/caregiver-assignments` | hew, admin | ❌ Missing |

### Children (HEW Write) — 🔶 Partial

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `PUT` | `/children/:id` | hew, admin | ❌ Missing |

### Vaccine Records (HEW Write) — 🔶 Partial

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `POST` | `/children/:childId/vaccine-records` | hew, admin | ❌ Missing |

### Reminders (HEW Write) — 🔶 Partial

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `POST` | `/reminders` | admin, hew | ❌ Missing |
| `PUT` | `/reminders/:id` | admin, hew | ❌ Missing |

### Follow-ups (HEW Write) — 🔶 Partial

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `POST` | `/follow-ups` | admin, hew | ❌ Missing |
| `PUT` | `/follow-ups/:id` | admin, hew | ❌ Missing |

### Home Visits (HEW Full CRUD) — ❌ Missing (full module)

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `POST` | `/home-visits` | hew, admin | ❌ Missing |
| `PUT` | `/home-visits/:id` | hew, admin | ❌ Missing |
| `PUT` | `/home-visits/:id/complete` | hew, admin | ❌ Missing |
| `DELETE` | `/home-visits/:id` | admin | ❌ Missing |

### Analytics (HEW/Admin Dashboards) — ❌ Missing (full module)

| Method | Endpoint | Role | Mobile Status |
|--------|----------|------|---------------|
| `GET` | `/analytics/overview` | any auth | ❌ Missing |
| `GET` | `/analytics/coverage` | any auth | ❌ Missing |
| `GET` | `/analytics/zero-dose` | any auth | ❌ Missing |
| `GET` | `/analytics/defaulters` | any auth | ❌ Missing |
| `GET` | `/analytics/area-tree` | any auth | ❌ Missing |
| `GET` | `/analytics/heatmap` | any auth | ❌ Missing |

---

## Broken Mobile API Functions

Functions that exist in the mobile API client but call backend routes that **do not exist**.

| Function | File | Calls | Problem |
|----------|------|-------|---------|
| `getMyCaregiverProfile()` | `profiles.ts` | `GET /caregivers/me` | ❌ No such backend route |
| `getMyHewProfile()` | `profiles.ts` | `GET /hews/me` | ❌ No such backend route |

The correct endpoints are `GET /profiles/me` (for base profile; already has `getMyProfile()`).

---

## Summary

| Category | Count |
|----------|-------|
| Caregiver endpoints missing mobile client | **22** |
| HEW-specific endpoints missing mobile client | **24** |
| Broken mobile functions (hitting non-existent routes) | **2** |
| **Total unimplemented API functions** | **46** |
