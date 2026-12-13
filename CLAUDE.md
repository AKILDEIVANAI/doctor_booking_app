# Clinic Booking App: Project Rules

## Stack
- Next.js (frontend + server routes)
- Supabase (Postgres database + auth)
- Deployed on Vercel

## What the app does
- Patients book appointment slots from their phone.
- Staff see today's queue.

## Hard rules

### 1. No double booking, enforced in the database
- Two people must never get the same slot.
- Enforce it in Postgres (e.g. a UNIQUE constraint or exclusion constraint on the slot), not in the UI or app code.
- UI checks are for user experience only; the database is the source of truth and must reject a second booking even if two requests arrive at the same moment.

### 2. Mobile first
- Design for phone screens first, then scale up to tablet/desktop.
- Buttons and tap targets must be big (at least 44x44px) and text easy to read (base font at least 16px, good contrast).

### 3. No secrets in code
- No passwords, API keys, tokens or other secrets in source code, commits, or logs.
- Everything secret goes in `.env` (`.env.local` for local dev) and in Vercel environment variables for deployment.
- `.env*` files must be in `.gitignore`. Commit only a `.env.example` with empty placeholder values.
- Only values that are safe to be public may use the `NEXT_PUBLIC_` prefix. The Supabase service-role key must never reach the browser.

## How to work with me
- **Before building any feature:** describe what you plan to build and wait for my explicit "yes". Do not write code for it until then.
- **For every technical choice:** state the trade-off in one line before committing to it.
  Format: `Choice: X. Trade-off: <gain> vs <cost>.`
