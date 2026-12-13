// Slot rules shown in the UI. The database enforces the same rules
// (see supabase/migrations/0001_bookings.sql); this file is only for display.

export const CLINIC_TIME_ZONE = "Asia/Kolkata";
export const SLOT_MINUTES = 5;
export const OPEN_HOUR = 9; // first slot 09:00
export const CLOSE_HOUR = 17; // last slot 16:55, ends 17:00
export const MAX_DAYS_AHEAD = 30;

/** All slot start times in a day as "HH:MM", e.g. "09:00" … "16:55". */
export function allSlotTimes(): string[] {
  const times: string[] = [];
  for (let m = OPEN_HOUR * 60; m < CLOSE_HOUR * 60; m += SLOT_MINUTES) {
    times.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  }
  return times;
}

/** Current clinic-local date ("YYYY-MM-DD") and time ("HH:MM"). */
export function clinicNow(now: Date = new Date()): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CLINIC_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

/** Add whole days to a "YYYY-MM-DD" date. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Free slots for a date: not booked, and not already past if the date is today. */
export function freeSlots(date: string, booked: string[], now: Date = new Date()): string[] {
  const taken = new Set(booked.map((t) => t.slice(0, 5)));
  const { date: today, time: nowTime } = clinicNow(now);
  if (date < today) return [];
  return allSlotTimes().filter((t) => !taken.has(t) && (date > today || t > nowTime));
}

/** "09:05" → "9:05 am", "13:30" → "1:30 pm". */
export function formatTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  const suffix = h < 12 ? "am" : "pm";
  return `${((h + 11) % 12) + 1}:${pad(m)} ${suffix}`;
}

/** "2026-12-14" → "Monday, 14 December 2026". */
export function formatDate(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-IN", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Strip spaces/dashes; valid if 10 digits, optionally prefixed by +91. */
export function normalisePhone(raw: string): string | null {
  const p = raw.replace(/[\s-]/g, "");
  return /^(\+91)?[0-9]{10}$/.test(p) ? p : null;
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}
