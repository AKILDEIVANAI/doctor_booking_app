import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, allSlotTimes, clinicNow, formatTime, freeSlots, normalisePhone } from "../lib/slots.ts";

test("96 slots from 09:00 to 16:55, every 5 minutes", () => {
  const s = allSlotTimes();
  assert.equal(s.length, 96);
  assert.equal(s[0], "09:00");
  assert.equal(s[1], "09:05");
  assert.equal(s.at(-1), "16:55");
});

test("clinicNow uses India time", () => {
  // 2026-12-13 20:00 UTC = 2026-12-14 01:30 IST
  assert.deepEqual(clinicNow(new Date("2026-12-13T20:00:00Z")), { date: "2026-12-14", time: "01:30" });
});

test("freeSlots hides booked slots on a future date", () => {
  const now = new Date("2026-12-13T03:30:00Z"); // 09:00 IST on the 13th
  const free = freeSlots("2026-12-14", ["09:00:00", "10:30:00"], now);
  assert.equal(free.length, 94);
  assert.ok(!free.includes("09:00"));
  assert.ok(!free.includes("10:30"));
});

test("freeSlots hides past times today, and everything on past dates", () => {
  const now = new Date("2026-12-13T07:32:00Z"); // 13:02 IST
  const free = freeSlots("2026-12-13", [], now);
  assert.equal(free[0], "13:05");
  assert.deepEqual(freeSlots("2026-12-12", [], now), []);
  assert.deepEqual(freeSlots("2026-12-13", [], new Date("2026-12-13T11:30:00Z")), []); // 17:00 IST
});

test("addDays crosses month and year ends", () => {
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(addDays("2026-12-13", 30), "2027-01-12");
});

test("formatTime is 12-hour", () => {
  assert.equal(formatTime("09:05"), "9:05 am");
  assert.equal(formatTime("12:00"), "12:00 pm");
  assert.equal(formatTime("16:55"), "4:55 pm");
});

test("normalisePhone accepts 10 digits with optional +91", () => {
  assert.equal(normalisePhone("98765 43210"), "9876543210");
  assert.equal(normalisePhone("+91 98765-43210"), "+919876543210");
  assert.equal(normalisePhone("12345"), null);
  assert.equal(normalisePhone("abcdefghij"), null);
});
