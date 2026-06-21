# VaxiLink — Deployment Guide

Three deployables:

| Part | Target | Output |
|------|--------|--------|
| `backend/` | Render (free) or Fly.io/Koyeb | Public HTTPS API |
| `web/` | Vercel | Admin dashboard URL |
| `mobile/` | EAS Build (Expo) | Installable `.apk` for testers |

**Order matters:** deploy the **backend first** — both the web app and the APK
need its URL baked in.

---

## 0. Prerequisites (once)

1. **Supabase project** already exists (you have the URL + keys).
2. **Apply the two pending migrations** before anything else — the app expects
   them in production:
   - `backend/supabase/migrations/20260621_soft_delete_households.sql`
   - `backend/supabase/migrations/20260621_increment_content_views.sql`

   Apply with the Supabase CLI (`supabase db push`) or paste each file into the
   Supabase Dashboard → SQL Editor and run it.
3. Accounts: [Render](https://render.com), [Vercel](https://vercel.com), and an
   [Expo](https://expo.dev) account (you have one).

---

## 1. Backend → Render (free)

The repo ships a Render Blueprint at `render.yaml`.

1. Push the repo to GitHub.
2. Render Dashboard → **New → Blueprint** → pick the repo. Render reads
   `render.yaml` and creates the `vaxilink-backend` web service
   (root dir `backend`, build `npm install --include=dev && npm run build`, start `npm start`,
   health check `/health`).
3. When prompted, set the **secret env vars** (they're marked `sync:false`):
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `JWT_SECRET` (any long random string, ≥10 chars)
   - `EXPO_ACCESS_TOKEN` (optional — only if pushing notifications via Expo)
   `NODE_ENV=production` is already set; `PORT` is injected by Render.
4. Deploy. Your API is at `https://vaxilink-backend.onrender.com` (the host name
   Render assigns). Verify: open `https://<host>/health` → `{ "status": "ok" }`.

CORS already reflects any origin with credentials, so the web app and mobile app
work without extra config.

### ⚠️ Free-tier caveat & the keep-alive fix
Render Free **spins the service down after ~15 min idle** (next request cold-starts
in ~50s) and the **in-app reminder/notification worker is paused while asleep**.
For a tester build that's usually fine. To keep it awake:

- Create a free [UptimeRobot](https://uptimerobot.com) (or
  [cron-job.org](https://cron-job.org)) monitor that GETs
  `https://<host>/health` every 10 minutes. This keeps the instance — and the
  reminder worker — alive within the free monthly hours.

### Non-sleeping free alternatives
The backend is a plain Node app (`npm install && npm run build && npm start`), so
any Node host works:

- **Koyeb** — create a Node service from the GitHub repo, root dir `backend`,
  build `npm install --include=dev && npm run build`, run `npm start`, set the
  same env vars. Free nano instance stays running 24/7 (worker stays alive).
- **Railway** — new project from the repo, root dir `backend`, same
  build/start commands and env vars.

Whichever host you pick, the public URL it gives you is what goes into the web
and mobile configs below.

---

## 2. Web → Vercel

1. Vercel Dashboard → **Add New → Project** → import the repo.
2. **Root Directory: `web`** (important — this is a monorepo). Vercel
   auto-detects Next.js; leave build/output settings default.
3. **Environment Variables** → add:
   - `NEXT_PUBLIC_API_URL` = your backend URL from step 1
     (e.g. `https://vaxilink-backend.onrender.com`) — no trailing slash, no
     `/api` suffix.
4. Deploy. You get `https://<project>.vercel.app`.

> `NEXT_PUBLIC_API_URL` is inlined at **build** time. If you change the backend
> URL later, redeploy the web project so the new value is baked in.

---

## 3. Mobile → EAS Build (`.apk` for testers)

Config is ready: `app.json` (package `com.vaxilink.app`, permission plugins) and
`eas.json` (build profiles). The API URL is injected per profile from
`eas.json` → `env.EXPO_PUBLIC_API_URL`.

### `preview` vs `production` — which one?
> **You asked what `preview` does.**
- **`preview`** → builds a standalone **`.apk`** (`buildType: apk`,
  `distribution: internal`). An APK installs **directly** on any Android phone —
  this is the file you share with testers. **Use this one.**
- **`production`** → builds an **`.aab`** (Android App Bundle). An AAB **cannot
  be installed directly**; it's only for uploading to the Google Play Store.

### Steps
1. Install the CLI and log in:
   ```bash
   npm install -g eas-cli
   eas login
   ```
2. Edit `mobile/eas.json` and replace the placeholder in **both** the `preview`
   and `production` profiles:
   ```json
   "env": { "EXPO_PUBLIC_API_URL": "https://vaxilink-backend.onrender.com" }
   ```
3. From `mobile/`, link the project (creates the EAS project + writes the
   `projectId` into `app.json`):
   ```bash
   cd mobile
   eas init
   ```
4. Build the shareable APK:
   ```bash
   eas build -p android --profile preview
   ```
5. When it finishes, EAS prints a download link (also under
   expo.dev → your project → Builds). Download the `.apk` and share it with
   testers. They tap it to install (Android may prompt to allow installs from
   the browser/files app).

### Notes
- **Maps work without a Google key.** The household + find-clinics screens render
  OpenStreetMap tiles via `UrlTile`, so no Google Maps API key is needed. (The
  empty `googleMaps.apiKey` in `app.json` just keeps the required Android
  meta-data tag present so the map view doesn't crash.)
- **Password reset deep links:** in Supabase → Authentication → URL
  Configuration, add the web reset URL (`https://<project>.vercel.app/reset-password`)
  and the app scheme (`vaxilink://reset-password`) to the allowed redirect URLs,
  or password-reset emails won't return users to the right place.
- Bump `android.versionCode` in `app.json` for each new APK you distribute.

---

## Environment variable matrix

| Variable | Backend (Render/Fly) | Web (Vercel) | Mobile (eas.json) |
|----------|:---:|:---:|:---:|
| `SUPABASE_URL` | ✅ | | |
| `SUPABASE_ANON_KEY` | ✅ | | |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | | |
| `JWT_SECRET` | ✅ | | |
| `EXPO_ACCESS_TOKEN` | optional | | |
| `NEXT_PUBLIC_API_URL` | | ✅ (= backend URL) | |
| `EXPO_PUBLIC_API_URL` | | | ✅ (= backend URL) |

`.env.example` files are committed in `backend/`, `web/`, and `mobile/` for
reference. Real `.env` files stay local (gitignored).

---

## Redeploy checklist when the backend URL changes
1. Update `NEXT_PUBLIC_API_URL` in Vercel → redeploy web.
2. Update `EXPO_PUBLIC_API_URL` in `eas.json` → rebuild the APK.
