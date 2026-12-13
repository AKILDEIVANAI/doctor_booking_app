-- Version 1: patient bookings.
-- The database, not the app, guarantees that no two people get the same slot.
-- Clinic-local time (Asia/Kolkata) is stored as a plain date + time.

create table public.bookings (
  id           uuid primary key default gen_random_uuid(),
  slot_date    date not null,
  slot_time    time(0) not null,
  patient_name text not null,
  phone        text not null,
  created_at   timestamptz not null default now(),

  -- THE guard: one booking per slot, enforced atomically by Postgres.
  constraint bookings_one_per_slot unique (slot_date, slot_time),

  -- Only real 5-minute slots between 09:00 and 16:55 (last slot ends 17:00).
  constraint bookings_slot_in_hours
    check (slot_time between time '09:00' and time '16:55'),
  constraint bookings_slot_on_5min
    check (extract(minute from slot_time)::int % 5 = 0
           and extract(second from slot_time) = 0),

  constraint bookings_name_ok
    check (char_length(btrim(patient_name)) between 1 and 100),
  -- 10-digit Indian mobile, optionally prefixed with +91 (stored normalised).
  constraint bookings_phone_ok
    check (phone ~ '^(\+91)?[0-9]{10}$')
);

-- Patients never read this table directly: names and phones stay private.
alter table public.bookings enable row level security;
revoke all on public.bookings from anon, authenticated;

-- Returns only which times are taken on a date. No names, no phones.
create or replace function public.get_booked_times(p_date date)
returns setof time
language sql
stable
security definer
set search_path = public
as $$
  select slot_time from public.bookings where slot_date = p_date order by slot_time;
$$;

-- Books one slot. Raises unique_violation (23505) if someone else got it first.
create or replace function public.book_slot(
  p_date  date,
  p_time  time,
  p_name  text,
  p_phone text
)
returns table (id uuid, slot_date date, slot_time time, patient_name text)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_now   timestamp := now() at time zone 'Asia/Kolkata';
  v_phone text      := regexp_replace(coalesce(p_phone, ''), '[\s-]', '', 'g');
begin
  if p_date + p_time <= v_now then
    raise exception 'slot_in_past' using errcode = '22023';
  end if;
  if p_date > (v_now::date + 30) then
    raise exception 'slot_too_far' using errcode = '22023';
  end if;

  return query
    insert into public.bookings as b (slot_date, slot_time, patient_name, phone)
    values (p_date, p_time, btrim(p_name), v_phone)
    returning b.id, b.slot_date, b.slot_time, b.patient_name;
end;
$$;

revoke all on function public.get_booked_times(date) from public;
revoke all on function public.book_slot(date, time, text, text) from public;
grant execute on function public.get_booked_times(date) to anon, authenticated;
grant execute on function public.book_slot(date, time, text, text) to anon, authenticated;
