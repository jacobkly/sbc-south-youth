-- Sign-ups for a big event, like winter camp. An owner turns them on for one
-- event and says who can come, how many spots there are, and how to pay.
--
-- Someone signs up on the public site and lands on the waitlist. They pay
-- outside the site, an owner checks, and marking them paid gives them a spot.
-- Spots go to whoever pays first, and the last one never goes twice.
--
-- The answers hold phone numbers of students under 18 and their parents, so
-- only owners read them, no copy of them goes in Activity, and they're
-- deleted 60 days after the event.

create type site.registration_status as enum ('waitlisted', 'registered', 'cancelled');

create table site.event_signups (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null unique references site.events (id) on delete cascade,
  is_open boolean not null default false,
  min_age smallint not null default 15 check (min_age between 10 and 18),
  spots integer not null check (spots between 1 and 1000),
  -- The last day to sign up, in Los Angeles.
  closes_on date,
  -- Shown only to someone who has signed up.
  how_to_pay text check (char_length(btrim(how_to_pay)) between 1 and 500),
  updated_by uuid default auth.uid() references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table site.event_signups is
  'Which events take sign-ups, and their limits. Owners only. The site reads site.public_signups().';

create table site.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references site.events (id) on delete restrict,
  first_name text not null check (char_length(btrim(first_name)) between 1 and 80),
  last_name text not null check (char_length(btrim(last_name)) between 1 and 80),
  phone text not null check (char_length(phone) between 10 and 25),
  email text check (char_length(email) <= 254),
  is_minor boolean not null,
  guardian_name text check (char_length(btrim(guardian_name)) between 1 and 80),
  guardian_phone text check (char_length(guardian_phone) between 10 and 25),
  guardian_agreed boolean not null default false,
  emergency_name text not null check (char_length(btrim(emergency_name)) between 1 and 80),
  emergency_phone text not null check (char_length(emergency_phone) between 10 and 25),
  -- Both optional, in their own words: food to watch out for, and anything else.
  food_note text check (char_length(btrim(food_note)) between 1 and 500),
  other_note text check (char_length(btrim(other_note)) between 1 and 500),
  status site.registration_status not null default 'waitlisted',
  paid_at timestamptz,
  cancelled_at timestamptz,
  updated_by uuid references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not is_minor or (guardian_name is not null and guardian_phone is not null and guardian_agreed)),
  check (status <> 'registered' or paid_at is not null),
  check (status <> 'waitlisted' or paid_at is null),
  check ((status = 'cancelled') = (cancelled_at is not null))
);

comment on table site.registrations is
  'Event sign-ups. Saved only by site.submit_registration(), read by owners, changed only by site.set_registration_status().';

create index registrations_event_idx on site.registrations (event_id, created_at, id);

-- The same person at the same number signs up once.
create unique index registrations_person_idx on site.registrations (
  event_id,
  lower(first_name),
  lower(last_name),
  (right(regexp_replace(phone, '\D', '', 'g'), 10))
) where status <> 'cancelled';

alter table site.event_signups enable row level security;
alter table site.registrations enable row level security;

revoke all on table site.event_signups, site.registrations from public, anon, authenticated, service_role;

grant select on table site.event_signups to authenticated;
grant insert (event_id, is_open, min_age, spots, closes_on, how_to_pay) on table site.event_signups to authenticated;
grant update (is_open, min_age, spots, closes_on, how_to_pay) on table site.event_signups to authenticated;
grant select, delete on table site.registrations to authenticated;

create policy "Owners read sign-up settings"
  on site.event_signups for select
  to authenticated
  using ((select public.has_role('owner')));

create policy "Owners add sign-up settings"
  on site.event_signups for insert
  to authenticated
  with check ((select public.has_role('owner')) and not (select public.needs_code()));

create policy "Owners change sign-up settings"
  on site.event_signups for update
  to authenticated
  using ((select public.has_role('owner')) and not (select public.needs_code()))
  with check ((select public.has_role('owner')) and not (select public.needs_code()));

create policy "Owners read registrations"
  on site.registrations for select
  to authenticated
  using ((select public.has_role('owner')));

create policy "Owners delete cancelled registrations"
  on site.registrations for delete
  to authenticated
  using (status = 'cancelled' and (select public.has_role('owner')) and not (select public.needs_code()));

-- Spots can't drop below how many people already have one.
create function site.guard_event_signups()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_taken integer;
begin
  select count(*) into v_taken
  from site.registrations r
  where r.event_id = new.event_id and r.status = 'registered';

  if new.spots < v_taken then
    raise exception 'People already have % spots, so there can''t be fewer.', v_taken using errcode = '22023';
  end if;
  return new;
end;
$$;

revoke execute on function site.guard_event_signups() from public, anon, authenticated, service_role;

create trigger guard_event_signups
  before update of spots on site.event_signups
  for each row execute function site.guard_event_signups();

create trigger set_updated_by
  before insert or update on site.event_signups
  for each row execute function site.set_updated_by();

create trigger set_updated_at
  before update on site.event_signups
  for each row execute function public.set_updated_at();

create trigger set_updated_at
  before update on site.registrations
  for each row execute function public.set_updated_at();

-- How to pay stays out, since it holds an account name.
create trigger log_activity
  after insert or update or delete on site.event_signups
  for each row execute function public.log_activity(
    'site', 'event_signup', '', 'is_open', 'min_age', 'spots', 'closes_on'
  );

-- Only that a sign-up's status changed, never whose. The nightly cleanup
-- isn't anyone's doing, so its deletes aren't logged.
create trigger log_activity
  after update of status on site.registrations
  for each row execute function public.log_activity('site', 'registration', '', 'status');

create trigger log_deletion
  after delete on site.registrations
  for each row when (auth.uid() is not null)
  execute function public.log_activity('site', 'registration', '', 'status');

alter policy "Activity is readable by scope"
  on public.activity_log
  using (
    case scope
      when 'site' then
        case entity_type
          when 'message' then (select public.has_role('site_messages'))
          when 'headcount' then (select public.has_role('attendance'))
          when 'event_signup' then (select public.has_role('owner'))
          when 'registration' then (select public.has_role('owner'))
          else (select public.has_role('site_editor', 'site_messages'))
        end
      when 'finances' then (select public.has_role('finance_viewer'))
      when 'platform' then (select public.has_role('owner'))
      else false
    end
  );

-- Whether an event takes sign-ups right now: open, full, or closed. Null
-- when it has no sign-ups, or isn't out.
create function site.signup_state(p_event_id uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when not s.is_open
      or e.starts_at <= now()
      or s.closes_on < (now() at time zone 'America/Los_Angeles')::date
      then 'closed'
    when (
      select count(*) from site.registrations r where r.event_id = e.id and r.status = 'registered'
    ) >= s.spots
      then 'full'
    else 'open'
  end
  from site.event_signups s
  join site.events e on e.id = s.event_id
  where e.id = p_event_id and e.status = 'published';
$$;

revoke execute on function site.signup_state(uuid) from public, anon, authenticated, service_role;

-- What the public site shows. How to pay isn't here: only signing up gives it.
create function site.public_signups()
returns table (event_id uuid, state text, min_age smallint, spots integer, closes_on date)
language sql
stable
security definer
set search_path = ''
as $$
  select s.event_id, site.signup_state(s.event_id), s.min_age, s.spots, s.closes_on
  from site.event_signups s
  join site.events e on e.id = s.event_id
  where e.status = 'published'
  order by e.starts_at, e.id;
$$;

revoke execute on function site.public_signups() from public, anon, authenticated;
grant execute on function site.public_signups() to service_role;

-- A phone number with its area code: 10 to 15 digits and the usual punctuation.
create function site.is_phone(p_value text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(
    char_length(p_value) <= 25
    and p_value ~ '^\+?[0-9 ().-]+$'
    and char_length(regexp_replace(p_value, '\D', '', 'g')) between 10 and 15,
    false
  );
$$;

revoke execute on function site.is_phone(text) from public, anon, authenticated, service_role;

-- Puts someone on an event's waitlist for the site's server, which has
-- already checked the form and its bot protection. This checks the answers
-- again and keeps only the ones the form takes.
--
-- Returns a status, plus how_to_pay when they're on the list:
--   waitlisted  they're on it now
--   already     they were on it, or already have a spot
--   full        every spot is paid for
--   closed      this event isn't taking sign-ups
--
-- A whole group signs up on the same church wifi, so one address gets 60 an
-- hour, counted apart from messages.
create function site.submit_registration(p_event_id uuid, p_answers jsonb, p_ip_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space constant text := E' \t\r\n';
  v_first text := nullif(btrim(p_answers ->> 'first_name', v_space), '');
  v_last text := nullif(btrim(p_answers ->> 'last_name', v_space), '');
  v_phone text := nullif(btrim(p_answers ->> 'phone', v_space), '');
  v_email text := nullif(btrim(p_answers ->> 'email', v_space), '');
  v_minor boolean;
  v_guardian_name text;
  v_guardian_phone text;
  v_agreed boolean := false;
  v_emergency_name text := nullif(btrim(p_answers ->> 'emergency_name', v_space), '');
  v_emergency_phone text := nullif(btrim(p_answers ->> 'emergency_phone', v_space), '');
  v_food text := nullif(btrim(p_answers ->> 'food_note', v_space), '');
  v_other text := nullif(btrim(p_answers ->> 'other_note', v_space), '');
  v_signups site.event_signups;
  v_state text;
  v_key text;
begin
  if p_event_id is null or p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Send the event and the answers.' using errcode = '22023';
  end if;

  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Send a hash of the sender''s address, never the address.' using errcode = '22023';
  end if;

  if v_first is null or v_last is null then
    raise exception 'Add a first and last name.' using errcode = '22023';
  end if;

  if greatest(char_length(v_first), char_length(v_last)) > 80 then
    raise exception 'Keep each name under 80 characters.' using errcode = '22023';
  end if;

  if not site.is_phone(v_phone) then
    raise exception 'Add a phone number with its area code.' using errcode = '22023';
  end if;

  if v_email is not null and (char_length(v_email) > 254 or v_email !~ '^[^@\s]+@[^@\s]+$') then
    raise exception 'That email doesn''t look right.' using errcode = '22023';
  end if;

  if jsonb_typeof(p_answers -> 'is_minor') is distinct from 'boolean' then
    raise exception 'Choose an age.' using errcode = '22023';
  end if;
  v_minor := (p_answers ->> 'is_minor')::boolean;

  -- An adult's parent isn't asked about, so nothing sent about one is kept.
  if v_minor then
    v_guardian_name := nullif(btrim(p_answers ->> 'guardian_name', v_space), '');
    v_guardian_phone := nullif(btrim(p_answers ->> 'guardian_phone', v_space), '');
    v_agreed := coalesce(p_answers -> 'guardian_agreed' = 'true'::jsonb, false);

    if v_guardian_name is null or char_length(v_guardian_name) > 80 or not site.is_phone(v_guardian_phone) then
      raise exception 'Add a parent or guardian''s name and phone number.' using errcode = '22023';
    end if;
    if not v_agreed then
      raise exception 'A parent or guardian has to say yes first.' using errcode = '22023';
    end if;
  end if;

  if v_emergency_name is null or char_length(v_emergency_name) > 80 or not site.is_phone(v_emergency_phone) then
    raise exception 'Add an emergency contact''s name and phone number.' using errcode = '22023';
  end if;

  if greatest(char_length(v_food), char_length(v_other)) > 500 then
    raise exception 'Keep each note under 500 characters.' using errcode = '22023';
  end if;

  -- One at a time for each event, so nobody signs up as the last spot goes.
  select * into v_signups from site.event_signups s where s.event_id = p_event_id for update;
  v_state := site.signup_state(p_event_id);
  if v_state is null or v_state = 'closed' then
    return jsonb_build_object('status', 'closed');
  end if;

  if v_minor and v_signups.min_age >= 18 then
    raise exception 'This one is for people 18 and older.' using errcode = '22023';
  end if;

  v_key := encode(sha256(convert_to(p_ip_hash || ':registration', 'UTF8')), 'hex');
  perform pg_advisory_xact_lock(hashtext('site.submit_registration'), hashtext(v_key));

  if (
    select count(*) from site.form_rate_limits r
    where r.ip_hash = v_key and r.created_at > now() - interval '1 hour'
  ) >= 60 then
    raise exception 'A lot of people just signed up from here. Try again in an hour.' using errcode = 'PT429';
  end if;

  insert into site.form_rate_limits (ip_hash) values (v_key);

  if exists (
    select 1 from site.registrations r
    where r.event_id = p_event_id
      and r.status <> 'cancelled'
      and lower(r.first_name) = lower(v_first)
      and lower(r.last_name) = lower(v_last)
      and right(regexp_replace(r.phone, '\D', '', 'g'), 10) = right(regexp_replace(v_phone, '\D', '', 'g'), 10)
  ) then
    return jsonb_build_object('status', 'already', 'how_to_pay', v_signups.how_to_pay);
  end if;

  if v_state = 'full' then
    return jsonb_build_object('status', 'full');
  end if;

  insert into site.registrations (
    event_id, first_name, last_name, phone, email, is_minor, guardian_name, guardian_phone, guardian_agreed,
    emergency_name, emergency_phone, food_note, other_note
  ) values (
    p_event_id, v_first, v_last, v_phone, v_email, v_minor, v_guardian_name, v_guardian_phone, v_agreed,
    v_emergency_name, v_emergency_phone, v_food, v_other
  );

  return jsonb_build_object('status', 'waitlisted', 'how_to_pay', v_signups.how_to_pay);
end;
$$;

revoke execute on function site.submit_registration(uuid, jsonb, text) from public, anon, authenticated;
grant execute on function site.submit_registration(uuid, jsonb, text) to service_role;

-- Moves someone between the waitlist, a spot, and cancelled. Giving a spot
-- records when they paid, and stops at the event's limit. A cancelled person
-- who had paid keeps the date, so whoever pays them back can see it.
create function site.set_registration_status(p_id uuid, p_status site.registration_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_id uuid;
  v_spots integer;
  v_row site.registrations;
begin
  if not (select public.has_role('owner')) then
    raise exception 'Only an owner can change a sign-up.' using errcode = '42501';
  end if;
  perform public.require_aal2();

  if p_status is null then
    raise exception 'Choose a status.' using errcode = '22023';
  end if;

  select r.event_id into v_event_id from site.registrations r where r.id = p_id;
  if not found then
    raise exception 'That sign-up doesn''t exist.' using errcode = 'P0002';
  end if;

  -- Locked first, so two owners can't both give out the last spot.
  select s.spots into v_spots from site.event_signups s where s.event_id = v_event_id for update;
  select * into v_row from site.registrations r where r.id = p_id for update;

  if v_row.status = p_status then
    return;
  end if;

  if p_status = 'registered' and (
    select count(*) from site.registrations r where r.event_id = v_event_id and r.status = 'registered'
  ) >= v_spots then
    raise exception 'All % spots are taken.', v_spots using errcode = '55000';
  end if;

  if v_row.status = 'cancelled' and exists (
    select 1 from site.registrations r
    where r.event_id = v_event_id
      and r.id <> v_row.id
      and r.status <> 'cancelled'
      and lower(r.first_name) = lower(v_row.first_name)
      and lower(r.last_name) = lower(v_row.last_name)
      and right(regexp_replace(r.phone, '\D', '', 'g'), 10) = right(regexp_replace(v_row.phone, '\D', '', 'g'), 10)
  ) then
    raise exception 'They signed up again, so use that sign-up instead.' using errcode = '55000';
  end if;

  update site.registrations r
  set status = p_status,
      paid_at = case p_status
        when 'registered' then coalesce(r.paid_at, now())
        when 'waitlisted' then null
        else r.paid_at
      end,
      cancelled_at = case when p_status = 'cancelled' then now() end,
      updated_by = auth.uid()
  where r.id = p_id;
end;
$$;

revoke execute on function site.set_registration_status(uuid, site.registration_status)
  from public, anon, service_role;
grant execute on function site.set_registration_status(uuid, site.registration_status) to authenticated;

-- Deletes every sign-up 60 days after its event ends, and returns how many went.
create function site.prune_registrations()
returns integer
language sql
set search_path = ''
as $$
  with pruned as (
    delete from site.registrations r
    using site.events e
    where e.id = r.event_id
      and e.ends_at < now() - interval '60 days'
    returning 1
  )
  select count(*)::integer from pruned;
$$;

revoke execute on function site.prune_registrations() from public, anon, authenticated, service_role;

-- After the other nightly jobs, between 2 and 3 AM in Los Angeles.
select cron.schedule('prune-registrations', '35 10 * * *', 'select site.prune_registrations()');
