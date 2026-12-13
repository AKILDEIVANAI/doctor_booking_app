import "server-only";
import { createClient } from "@supabase/supabase-js";

// Values come from .env.local (local) or Vercel env vars (deployed). Never hard-code them.
// The anon key is public by design; the bookings table itself is locked by RLS,
// and patients can only call the two functions in the migration.
export function supabaseServer() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Copy .env.example to .env.local.");
  }
  return createClient(url, anonKey, { auth: { persistSession: false } });
}
