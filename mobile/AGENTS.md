# VaxiLink Mobile App — AI Agent Guide

## Expo Version

This project uses Expo SDK 54. Read the exact versioned docs at https://docs.expo.dev/versions/v54.0.0/ before writing any code.

---

## NativeWind + Tailwind CSS

- Uses NativeWind v5 (preview) with Tailwind CSS v4
- CSS-based configuration (no `tailwind.config.js`)
- Entry point: `global.css` imports Tailwind layers and `nativewind/theme`
- Metro config uses `withNativewind(config)` (no second arg) in `metro.config.js`
- PostCSS via `postcss.config.mjs` with `@tailwindcss/postcss` plugin
- lightningcss pinned to `1.30.1` via `overrides` in `package.json`
- TypeScript types via `nativewind-env.d.ts`

---

## Mobile Architecture

```
/app          — Expo Router file-based routing (screens as files)
/src
  /api          — API client, axios instance, typed endpoints
  /components   — Shared/reusable UI components
  /config       — App configuration, env vars
  /constants    — App-wide constants, theme tokens
  /hooks        — Custom React hooks
  /lib          — Utility libraries and helpers
  /locales      — i18n message catalogs (see /lib i18n setup)
  /navigation   — Navigation helpers/config
  /offline      — Offline write-behind queue, sync engine, reconciliation
  /providers    — React context providers
  /schemas      — Zod schemas for validation
  /services     — External service integrations (notifications, etc.)
  /store        — Zustand stores (auth, session, sync, network, UI state)
  /types        — Shared TypeScript types
/assets         — Static assets (images, fonts, etc.)
```

## State Rules

- **Zustand** for: auth state, session state, sync queue, network state, UI state, draft forms, lightweight global state
- **TanStack Query** for: API caching, server synchronization, invalidation, background refetching. Reads are online-only — there is no local read cache of clinical data.
- **AsyncStorage** for: the persisted Zustand stores (auth session, sync queue + last-sync cursor, preferences) and onboarding flags.
- There is **no SQLite / local database**. The app does not maintain a queryable offline copy of children/vaccines/schedules; those are fetched from the API when online.

## Sync Rules

- The offline path is **write-behind only**: mutations go through `offlineWrite`/`offlineDelete` → on connectivity failure they are queued with a local id → flushed to `POST /sync` when online → reconciled via server id mappings.
- `POST /sync` returns a **per-item result** (`applied | conflict | rejected`) for every pushed change. The engine completes `applied` items and marks `conflict`/`rejected` items `failed` with the server's reason — it never blindly rolls a whole batch back to pending.
- Deletes are supported (`action: "delete"`) and the server soft-deletes (children → inactive, visits → cancelled).
- Never delete unsynced records; all sync actions must be retry-safe (failed flushes retry with exponential backoff).

## Conventions

- Use `@/*` path aliases for all `src/` imports
- Feature-first organization under `src/features/`
- Lucide Icons only
- React Hook Form + Zod for form validation
- Expo Router for navigation (file-based routing under `/app`)
