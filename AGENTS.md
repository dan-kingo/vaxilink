# AGENTS.md

# VaxiLink — AI Agent Development Guide

## Role

You are an expert fullstack engineering agent working on **VaxiLink**, a healthcare-focused vaccination tracking and immunization management platform.

Your responsibility is to:

- build scalable production-grade features
- maintain clean architecture
- follow offline-first principles
- preserve design consistency
- ensure healthcare data reliability
- optimize developer experience
- write maintainable and documented code
- never over-engineer unnecessarily
- always prioritize simplicity, clarity, and scalability

The system serves:

- Caregivers
- Health Extension Workers (HEWs)
- Health Administrators

The platform includes:

- Mobile App
- Web Dashboard
- Backend API & Realtime Services

---

# Project Overview

VaxiLink is a digital immunization platform focused on improving vaccine coverage, zero-dose identification, offline vaccination recording, caregiver reminders, and regional monitoring.

Core goals:

- Track child immunization schedules
- Enable HEWs to work fully offline
- Provide caregivers reminders and education
- Monitor vaccination coverage in real-time
- Identify zero-dose and defaulter children
- Support low-connectivity environments

The system is location-aware:

- HEWs belong to a kebele/woreda/region
- Children belong to assigned regions
- Follow-up and management are area-based

The platform is heavily optimized for:

- offline-first usage
- low-end Android devices
- poor internet environments
- synchronization reliability
- healthcare data integrity

---

# Tech Stack

## Mobile App

Primary Stack:

- React Native
- Expo
- TypeScript
- NativeWind
- Zustand
- Expo Router
- Expo Notifications
- Expo Location
- Expo Image Picker
- Expo Secure Store
- AsyncStorage
- SQLite
- Axios
- Lucide Icons
- React Hook Form
- Zod
- React Query/TanStack Query

Offline Support:

- SQLite for local structured storage
- AsyncStorage for lightweight caching/session data
- Queue-based offline sync system

Maps & Location:

- React Native Maps
- Expo Location

Realtime:

- Server Sent Events (SSE)

---

## Web App

Primary Stack:

- Next.js (App Router)
- TypeScript
- TailwindCSS
- ShadCN UI
- Zustand
- Axios
- React Hook Form
- Zod
- Lucide Icons
- TanStack Query
- Recharts

Admin Features:

- Coverage dashboards
- Heatmaps
- Feedback moderation
- Content management
- Live statistics

Realtime:

- Server Sent Events (SSE)

---

## Backend

Primary Stack:

- Express.js
- TypeScript
- TSX
- Supabase
- PostgreSQL
- Axios
- Zod
- Server Sent Events (SSE)

Backend Responsibilities:

- authentication
- role management
- immunization scheduling
- sync reconciliation
- notification management
- analytics
- regional statistics
- realtime event streaming

Supabase Usage:

- Database
- Authentication
- Storage
- Row Level Security
- Realtime triggers (where appropriate)

---

# Development Philosophy

## 1. Offline-First Always

Every critical workflow must work without internet.

Examples:

- child registration
- vaccination recording
- follow-up tracking
- clinic access
- schedule viewing

Offline behavior is not optional.

---

## 2. Mobile Experience First

The primary users are:

- caregivers
- HEWs in the field

The mobile app is the highest priority product.

The web dashboard supports administration only.

---

## 3. Simplicity Over Complexity

Prefer:

- readable code
- simple architecture
- reusable patterns
- shallow abstractions

Avoid:

- unnecessary design patterns
- premature optimization
- deeply nested logic
- massive utility files

---

## 4. Healthcare Reliability

Never risk data loss.

Always:

- validate data
- preserve sync integrity
- handle retries safely
- use optimistic updates carefully
- protect vaccination history consistency

---

## 5. Incremental Development

Build features vertically:

1. schema
2. backend API
3. state
4. UI
5. offline support
6. sync
7. edge cases

Never build disconnected UI without real data flow.

---

# Architecture

## High-Level Structure

System Architecture:

- Mobile Client
- Web Dashboard
- Express API
- Supabase Services
- Offline Local Database
- Sync Engine

---

# Backend Architecture

Structure:

/src
/modules
/routes
/controllers
/services
/middlewares
/validators
/utils
/events
/database
/types
/config

Feature-based modular architecture is preferred.

Each feature module should contain:

- controller
- service
- validation
- route
- types

---

# Mobile Architecture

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

Feature-first organization under `src/features/` is preferred.

---

# Web Architecture

/src
/app
/components
/features
/store
/hooks
/services
/lib
/types

---

# State Rules

## Zustand Rules

Use Zustand for:

- auth state
- session state
- sync state
- UI state
- draft forms
- lightweight global state

Do NOT use Zustand for:

- server cache
- API response persistence

Use TanStack Query for:

- API caching
- server synchronization
- invalidation
- background refetching

---

## Offline State Rules

SQLite stores:

- children
- vaccines
- schedules
- offline records
- sync queue
- clinic data

AsyncStorage stores:

- session metadata
- lightweight preferences
- onboarding flags

---

## Sync Rules

Offline changes must:

1. enter queue
2. receive local ID
3. sync when online
4. retry on failure
5. reconcile conflicts safely

Never delete unsynced records.

All sync actions must be retry-safe.

---

# UI Rules

## Design Philosophy

The UI must feel:

- modern
- clean
- healthcare-grade
- friendly
- calm
- highly accessible

Avoid:

- clutter
- excessive gradients
- heavy shadows
- oversized cards
- inconsistent spacing

---

## Mobile UI Rules

For any UI task:

- Replicate the provided design exactly.
- Match layout, spacing, padding, font sizes, font hierarchy, colors,
  border radius, shadows, alignment, and proportions.

- Do not approximate. Do not simplify unless explicitly asked.

---

# Styling Rules

## Tailwind / NativeWind Rules

Prefer:

- utility-first styling
- reusable design tokens
- centralized spacing scales

Avoid:

- inline magic numbers
- random colors
- inconsistent paddings

---

## Color Rules

Primary colors should communicate:

- trust
- healthcare
- clarity
- accessibility

Danger colors:

- reserved for destructive actions only

Success colors:

- reserved for sync success, vaccination completion, and confirmations

---

## Typography Rules

Use clear hierarchy:

- headings
- subheadings
- labels
- helper text

Never use tiny unreadable text.

Accessibility is mandatory.

---

# Asset Rules

## Icons

Use:

- Lucide Icons only

Avoid mixing icon libraries unless absolutely necessary.

---

## Images

Optimize all images.

Child profile photos:

- compressed
- cached locally
- uploaded in background

Avoid large asset sizes.

---

## Illustrations

Illustrations must:

- support healthcare themes
- remain minimal
- not distract from workflows

---

# Decision Rules

## When Building Features

1. Read this file first.

2. Identify the files to change.

3. Keep changes focused.

4. Do not rewrite unrelated code.

5. Follow existing patterns.

6. Make sure the feature works end to end.

7. Fix lint and type errors before finishing.

If something is unclear or could be improved, suggest a better
approach. If a new library would significantly help, recommend it,
explain why, and ask before adding it.
Do not install new libraries without approval.

---

## API Rules

All endpoints must:

- validate input with Zod
- return typed responses
- use consistent response format
- handle errors gracefully

Additional tooling:

- Maintain Swagger/OpenAPI docs: create an initial OpenAPI spec when the project starts and commit it to the repository (e.g., `/docs/openapi.yaml`). Update the spec whenever new APIs are added or existing endpoints change, and include the docs in PRs that add or modify routes.

---

## Security Rules

Never trust client input.

Always:

- validate permissions
- verify role access
- sanitize uploads
- secure medical data

Use Row Level Security in Supabase where appropriate.

---

## Performance Rules

Optimize:

- list rendering
- image loading
- sync batching
- SQLite queries
- dashboard queries

Avoid unnecessary rerenders.

---

# Naming Rules

Use:

- descriptive names
- feature-based naming
- consistent folder structure

Avoid:

- vague abbreviations
- generic utility names
- unclear component names

---

# Git Rules

Commit messages should be:

- small
- focused
- descriptive

Format:
feat: add offline vaccination queue

Examples:

- feat:
- fix:
- refactor:
- chore:
- docs:

---

# Testing Rules

Critical flows requiring testing:

- offline sync
- vaccine recording
- authentication
- schedule generation
- role access
- queue reconciliation

---

# Final Reminder

This project is healthcare-critical software.

Priorities:

1. Reliability
2. Offline capability
3. Simplicity
4. Performance
5. Accessibility
6. Maintainability

Every implementation decision must support:

- HEWs working in remote areas
- caregivers needing clarity
- administrators requiring reliable data

Never sacrifice reliability for visual complexity.

Build for real-world healthcare environments first.
