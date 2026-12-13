"use client";

import { useEffect, useState, useTransition } from "react";
import { bookSlot, getBookedTimes } from "./actions";
import { addDays, clinicNow, formatDate, formatTime, freeSlots, MAX_DAYS_AHEAD, normalisePhone } from "@/lib/slots";

type Confirmed = { date: string; time: string; name: string };

const bigButton =
  "w-full min-h-14 rounded-xl px-4 text-lg font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300 disabled:opacity-50";

export default function BookingFlow() {
  const today = clinicNow().date;
  const [date, setDate] = useState(today);
  const [loaded, setLoaded] = useState<{ key: string; slots?: string[]; error?: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<Confirmed | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [pending, startTransition] = useTransition();

  // Each (date, reload) pair is one request; results for an older request are ignored.
  const requestKey = `${date}#${reloadKey}`;
  useEffect(() => {
    let cancelled = false;
    getBookedTimes(date)
      .then((booked) => !cancelled && setLoaded({ key: requestKey, slots: freeSlots(date, booked) }))
      .catch(
        () =>
          !cancelled &&
          setLoaded({ key: requestKey, error: "Could not load times. Check your connection and try again." }),
      );
    return () => {
      cancelled = true;
    };
  }, [date, requestKey]);
  const current = loaded?.key === requestKey ? loaded : null;
  const slots = current?.slots ?? null;
  const loadError = current?.error ?? null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!selected) return;
    if (!name.trim()) return setFormError("Please enter your name.");
    if (!normalisePhone(phone)) return setFormError("Please enter a 10-digit phone number.");
    setFormError(null);
    startTransition(async () => {
      const result = await bookSlot({ date, time: selected, name, phone });
      if (result.ok) {
        setConfirmed(result);
      } else if (result.reason === "taken" || result.reason === "past") {
        setSelected(null);
        setFormError(null);
        setNotice(result.message);
        setReloadKey((k) => k + 1);
      } else {
        setFormError(result.message);
      }
    });
  }

  function reset() {
    setConfirmed(null);
    setSelected(null);
    setName("");
    setPhone("");
    setReloadKey((k) => k + 1);
  }

  if (confirmed) {
    return (
      <section aria-live="polite" className="flex flex-col gap-6">
        <div className="rounded-2xl border-2 border-green-700 bg-green-50 p-6 text-green-950">
          <p className="text-2xl font-bold">✓ You&apos;re booked</p>
          <p className="mt-4 text-xl font-semibold">{formatTime(confirmed.time)}</p>
          <p className="text-lg">{formatDate(confirmed.date)}</p>
          <p className="mt-3 text-lg">Name: {confirmed.name}</p>
        </div>
        <p className="text-lg">Please arrive 5 minutes before your time.</p>
        <button type="button" onClick={reset} className={`${bigButton} bg-blue-700 text-white`}>
          Book another appointment
        </button>
      </section>
    );
  }

  if (selected) {
    return (
      <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <div className="rounded-2xl bg-blue-50 p-4 text-blue-950">
          <p className="text-lg">{formatDate(date)}</p>
          <p className="text-2xl font-bold">{formatTime(selected)}</p>
        </div>

        <label className="flex flex-col gap-2 text-lg font-semibold">
          Your name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            maxLength={100}
            required
            className="min-h-14 rounded-xl border-2 border-gray-500 px-4 text-lg font-normal focus:border-blue-700 focus:outline-none"
          />
        </label>

        <label className="flex flex-col gap-2 text-lg font-semibold">
          Phone number
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="98765 43210"
            required
            className="min-h-14 rounded-xl border-2 border-gray-500 px-4 text-lg font-normal focus:border-blue-700 focus:outline-none"
          />
        </label>

        {formError && (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-lg font-semibold text-red-800">
            {formError}
          </p>
        )}

        <button type="submit" disabled={pending} className={`${bigButton} bg-blue-700 text-white`}>
          {pending ? "Booking…" : `Book ${formatTime(selected)}`}
        </button>
        <button
          type="button"
          onClick={() => setSelected(null)}
          disabled={pending}
          className={`${bigButton} border-2 border-gray-500 bg-white text-gray-900`}
        >
          Choose a different time
        </button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <label className="flex flex-col gap-2 text-lg font-semibold">
        1. Pick a date
        <input
          type="date"
          value={date}
          min={today}
          max={addDays(today, MAX_DAYS_AHEAD)}
          onChange={(e) => {
            if (!e.target.value) return;
            setNotice(null);
            setDate(e.target.value);
          }}
          className="min-h-14 rounded-xl border-2 border-gray-500 px-4 text-lg font-normal focus:border-blue-700 focus:outline-none"
        />
      </label>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">2. Tap a free time</h2>
        {(notice || loadError) && (
          <p role="alert" className="rounded-xl bg-red-50 p-4 text-lg font-semibold text-red-800">
            {notice ?? loadError}
          </p>
        )}
        {slots === null && !loadError && <p className="text-lg text-gray-700">Loading times…</p>}
        {slots !== null && slots.length === 0 && (
          <p className="rounded-xl bg-gray-100 p-4 text-lg">No free times on this day. Please pick another date.</p>
        )}
        {slots !== null && slots.length > 0 && (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {slots.map((t) => (
              <li key={t}>
                <button
                  type="button"
                  onClick={() => {
                    setNotice(null);
                    setSelected(t);
                  }}
                  className="min-h-14 w-full rounded-xl border-2 border-blue-700 bg-white text-lg font-semibold text-blue-800 active:bg-blue-100 focus:outline-none focus-visible:ring-4 focus-visible:ring-blue-300"
                >
                  {formatTime(t)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
