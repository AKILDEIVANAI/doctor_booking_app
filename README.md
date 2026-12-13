# Clinic booking app

Patients pick a date, tap a free 5-minute slot (9:00 am – 5:00 pm, India time), enter their name and phone, and get a confirmation.
Built with Next.js + Supabase, deployed on Vercel. Project rules are in `CLAUDE.md`.

## How double booking is prevented

The `bookings` table has `UNIQUE (slot_date, slot_time)`. Postgres accepts the first booking for a slot and rejects every other one,
even if they arrive at the same instant. The app just shows "someone just booked this slot" to the person who lost.
See `supabase/migrations/0001_bookings.sql`.

Patients can't read the table (Row Level Security). They can only call two database functions:
`get_booked_times(date)` (returns taken times, no names or phones) and `book_slot(...)`.

## Setup

1. Create a project at supabase.com.
2. In the Supabase dashboard, open **SQL Editor**, paste the contents of `supabase/migrations/0001_bookings.sql`, and run it.
3. In **Project Settings → API**, copy the Project URL and the publishable key (`sb_publishable_…`).
4. Copy `.env.example` to `.env.local` and fill in both values. Never commit `.env.local`.
5. Run it:

   ```bash
   npm install
   ```

   ```bash
   npm run dev
   ```

   Then open http://localhost:3000 (use your phone on the same Wi-Fi, or the browser's phone view).

## Deploy to Vercel

Import the GitHub repo in Vercel, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
under **Settings → Environment Variables**, and deploy.

## Checks

```bash
npm test
```

```bash
npm run lint
```

```bash
npm run build
```
