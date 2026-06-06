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
  /features     — Feature-based modules (feature-first)
  /hooks        — Custom React hooks
  /lib          — Utility libraries and helpers
  /providers    — React context providers
  /services     — External service integrations (notifications, etc.)
  /store        — Zustand stores (auth, session, sync, UI state)
  /types        — Shared TypeScript types
  /utils        — Pure utility functions
  /database     — SQLite database setup, migrations, queries
  /offline      — Offline sync engine, queue, reconciliation
  /schemas      — Zod schemas for validation
  /validators   — Validation helpers and transformers
  /screens      — Screen-level components (legacy, prefer /app)
  /navigation   — Navigation configuration (legacy, prefer /app)
/assets         — Static assets (images, fonts, etc.)
```

## State Rules

- **Zustand** for: auth state, session state, sync state, UI state, draft forms, lightweight global state
- **TanStack Query** for: API caching, server synchronization, invalidation, background refetching
- **SQLite** for: children, vaccines, schedules, offline records, sync queue, clinic data
- **AsyncStorage** for: session metadata, lightweight preferences, onboarding flags

## Sync Rules

- Offline changes → queue → local ID → sync when online → retry on failure → reconcile conflicts
- Never delete unsynced records
- All sync actions must be retry-safe

## Conventions

- Use `@/*` path aliases for all `src/` imports
- Feature-first organization under `src/features/`
- Lucide Icons only
- React Hook Form + Zod for form validation
- Expo Router for navigation (file-based routing under `/app`)
