"use server";

import { supabaseServer } from "@/lib/supabase";
import { normalisePhone } from "@/lib/slots";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

/** Times already booked on a date, as "HH:MM". */
export async function getBookedTimes(date: string): Promise<string[]> {
  if (!DATE_RE.test(date)) return [];
  const { data, error } = await supabaseServer().rpc("get_booked_times", { p_date: date });
  if (error) throw new Error("Could not load slots. Please try again.");
  return (data as string[]).map((t) => t.slice(0, 5));
}

export type BookingResult =
  | { ok: true; date: string; time: string; name: string }
  | { ok: false; reason: "taken" | "invalid" | "past" | "error"; message: string };

export async function bookSlot(input: {
  date: string;
  time: string;
  name: string;
  phone: string;
}): Promise<BookingResult> {
  const name = input.name.trim();
  const phone = normalisePhone(input.phone);
  if (!DATE_RE.test(input.date) || !TIME_RE.test(input.time) || !name || name.length > 100 || !phone) {
    return { ok: false, reason: "invalid", message: "Please check your name and 10-digit phone number." };
  }

  const { data, error } = await supabaseServer().rpc("book_slot", {
    p_date: input.date,
    p_time: input.time,
    p_name: name,
    p_phone: phone,
  });

  if (error) {
    // 23505 = unique_violation: the database refused a second booking for this slot.
    if (error.code === "23505") {
      return { ok: false, reason: "taken", message: "Sorry, someone just booked this slot. Please pick another time." };
    }
    if (error.code === "22023") {
      return { ok: false, reason: "past", message: "This time is no longer available. Please pick another time." };
    }
    if (error.code === "23514") {
      return { ok: false, reason: "invalid", message: "Please check your name and 10-digit phone number." };
    }
    return { ok: false, reason: "error", message: "Something went wrong. Please try again." };
  }

  const row = (data as { patient_name: string }[])[0];
  return { ok: true, date: input.date, time: input.time, name: row.patient_name };
}
