-- Signing up for a big event becomes registering for it.
--
-- The site can't see a payment, so it takes people's word. Someone fills in
-- the form, then says they've paid, or that they'll bring cash, and either
-- one gives them a spot right away. An owner checks the money later by name.
-- A free event skips paying. Once every spot is taken, the form is a
-- waitlist, and an owner gives out any spot that opens.
--
--   status      spot  what it means
--   unpaid      no    signed up, hasn't said how they're paying
--   registered  yes   has a spot, whether or not the money's been seen
--   waitlisted  no    signed up after every spot went
--   cancelled   no    not coming
--
-- Whether a payment still needs checking comes from said_paid_at and
-- paid_at, and is never stored on its own.

create type site.pay_method as enum ('cash_app', 'zelle', 'cash');

-- Settings: a price, no limit when spots is empty, and which extra questions
-- the form asks.
alter table site.event_signups
  add column price_cents integer check (price_cents between 1 and 100000),
  add column ask_emergency boolean not null default true,
  add column ask_food boolean not null default true,
  add column ask_other boolean not null default true,
  alter column spots drop not null;

comment on column site.event_signups.spots is 'How many can come. Empty means no limit.';
comment on column site.event_signups.price_cents is
  'What it costs, in cents. An event with no price and nothing in how_to_pay is free.';

grant insert (price_cents, ask_emergency, ask_food, ask_other) on table site.event_signups to authenticated;
grant update (price_cents, ask_emergency, ask_food, ask_other) on table site.event_signups to authenticated;

alter table site.registrations
  add column pay_method site.pay_method,
  -- Whose Cash App or Zelle it came from, often a parent's.
  add column payer_name text check (char_length(btrim(payer_name)) between 1 and 80),
  -- When they said they'd paid. paid_at is when an owner saw the money.
  add column said_paid_at timestamptz,
  -- A hash of the key that lets their own browser say how they're paying.
  add column pay_key_hash text check (pay_key_hash ~ '^[0-9a-f]{64}$'),
  alter column emergency_name drop not null,
  alter column emergency_phone drop not null,
  -- Having a spot used to mean having paid.
  drop constraint registrations_check1,
  add check ((emergency_name is null) = (emergency_phone is null)),
  add check (status <> 'unpaid' or (said_paid_at is null and paid_at is null)),
  add check (said_paid_at is null or (pay_method in ('cash_app', 'zelle') and payer_name is not null));

create unique index registrations_pay_key_idx on site.registrations (pay_key_hash) where pay_key_hash is not null;

comment on table site.registrations is
  'Event sign-ups. Saved only by site.submit_registration(), site.choose_payment(), and the owner-only functions here. Owners read them.';

-- The waitlist used to mean "hasn't paid yet".
alter table site.registrations disable trigger log_activity;
update site.registrations set status = 'unpaid' where status = 'waitlisted';
alter table site.registrations enable trigger log_activity;

-- Activity: what a leader did, never what the site saved, and still nobody's name.
drop trigger log_activity on site.registrations;
create trigger log_activity
  after update of status, paid_at on site.registrations
  for each row when (auth.uid() is not null)
  execute function public.log_activity('site', 'registration', '', 'status', 'paid_at');

drop trigger log_activity on site.event_signups;
create trigger log_activity
  after insert or update or delete on site.event_signups
  for each row execute function public.log_activity(
    'site', 'event_signup', '',
    'is_open', 'min_age', 'spots', 'closes_on', 'price_cents', 'ask_emergency', 'ask_food', 'ask_other'
  );

-- Full means the form takes people for the waitlist. It stays full while
-- anyone is waiting, so a spot that opens goes to them and not to whoever
-- fills in the form next.
create or replace function site.signup_state(p_event_id uuid)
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
    when s.spots is not null and (
      (select count(*) from site.registrations r where r.event_id = e.id and r.status = 'registered') >= s.spots
      or exists (select 1 from site.registrations r where r.event_id = e.id and r.status = 'waitlisted')
    )
      then 'full'
    else 'open'
  end
  from site.event_signups s
  join site.events e on e.id = s.event_id
  where e.id = p_event_id and e.status = 'published';
$$;

drop function site.public_signups();

-- What the public site shows. How to pay isn't here: only signing up gives it.
create function site.public_signups()
returns table (
  event_id uuid,
  state text,
  min_age smallint,
  spots integer,
  closes_on date,
  price_cents integer,
  ask_emergency boolean,
  ask_food boolean,
  ask_other boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    s.event_id, site.signup_state(s.event_id), s.min_age, s.spots, s.closes_on,
    s.price_cents, s.ask_emergency, s.ask_food, s.ask_other
  from site.event_signups s
  join site.events e on e.id = s.event_id
  where e.status = 'published'
  order by e.starts_at, e.id;
$$;

revoke execute on function site.public_signups() from public, anon, authenticated;
grant execute on function site.public_signups() to service_role;

-- The same person: their name and the last ten digits of their number.
create function site.same_person(a site.registrations, b site.registrations)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select a.event_id = b.event_id
    and lower(a.first_name) = lower(b.first_name)
    and lower(a.last_name) = lower(b.last_name)
    and right(regexp_replace(a.phone, '\D', '', 'g'), 10) = right(regexp_replace(b.phone, '\D', '', 'g'), 10);
$$;

revoke execute on function site.same_person(site.registrations, site.registrations)
  from public, anon, authenticated, service_role;

-- Checks a sign-up's answers and returns them tidied, or says what's wrong.
-- The public form and an owner's own form both come through here. An owner
-- can leave the emergency contact for later. Answers to questions the event
-- doesn't ask aren't kept.
create function site.check_registration(p_event_id uuid, p_answers jsonb, p_by_owner boolean)
returns site.registrations
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_space constant text := E' \t\r\n';
  v_signups site.event_signups;
  v_row site.registrations;
begin
  if p_event_id is null or p_answers is null or jsonb_typeof(p_answers) <> 'object' then
    raise exception 'Send the event and the answers.' using errcode = '22023';
  end if;

  select * into v_signups from site.event_signups s where s.event_id = p_event_id;

  v_row.event_id := p_event_id;
  v_row.first_name := nullif(btrim(p_answers ->> 'first_name', v_space), '');
  v_row.last_name := nullif(btrim(p_answers ->> 'last_name', v_space), '');
  v_row.phone := nullif(btrim(p_answers ->> 'phone', v_space), '');
  v_row.email := nullif(btrim(p_answers ->> 'email', v_space), '');
  v_row.guardian_agreed := false;

  if v_row.first_name is null or v_row.last_name is null then
    raise exception 'Add a first and last name.' using errcode = '22023';
  end if;

  if greatest(char_length(v_row.first_name), char_length(v_row.last_name)) > 80 then
    raise exception 'Keep each name under 80 characters.' using errcode = '22023';
  end if;

  if not site.is_phone(v_row.phone) then
    raise exception 'Add a phone number with its area code.' using errcode = '22023';
  end if;

  if v_row.email is not null and (char_length(v_row.email) > 254 or v_row.email !~ '^[^@\s]+@[^@\s]+$') then
    raise exception 'That email doesn''t look right.' using errcode = '22023';
  end if;

  if jsonb_typeof(p_answers -> 'is_minor') is distinct from 'boolean' then
    raise exception 'Choose an age.' using errcode = '22023';
  end if;
  v_row.is_minor := (p_answers ->> 'is_minor')::boolean;

  -- An adult's parent isn't asked about, so nothing sent about one is kept.
  if v_row.is_minor then
    v_row.guardian_name := nullif(btrim(p_answers ->> 'guardian_name', v_space), '');
    v_row.guardian_phone := nullif(btrim(p_answers ->> 'guardian_phone', v_space), '');
    v_row.guardian_agreed := coalesce(p_answers -> 'guardian_agreed' = 'true'::jsonb, false);

    if v_row.guardian_name is null or char_length(v_row.guardian_name) > 80
      or not site.is_phone(v_row.guardian_phone) then
      raise exception 'Add a parent or guardian''s name and phone number.' using errcode = '22023';
    end if;
    if not v_row.guardian_agreed then
      raise exception 'A parent or guardian has to say yes first.' using errcode = '22023';
    end if;
  end if;

  if coalesce(v_signups.ask_emergency, true) or p_by_owner then
    v_row.emergency_name := nullif(btrim(p_answers ->> 'emergency_name', v_space), '');
    v_row.emergency_phone := nullif(btrim(p_answers ->> 'emergency_phone', v_space), '');

    if not (p_by_owner and v_row.emergency_name is null and v_row.emergency_phone is null)
      and (v_row.emergency_name is null or char_length(v_row.emergency_name) > 80
        or not site.is_phone(v_row.emergency_phone)) then
      raise exception 'Add an emergency contact''s name and phone number.' using errcode = '22023';
    end if;
  end if;

  if coalesce(v_signups.ask_food, true) or p_by_owner then
    v_row.food_note := nullif(btrim(p_answers ->> 'food_note', v_space), '');
  end if;
  if coalesce(v_signups.ask_other, true) or p_by_owner then
    v_row.other_note := nullif(btrim(p_answers ->> 'other_note', v_space), '');
  end if;

  if greatest(char_length(v_row.food_note), char_length(v_row.other_note)) > 500 then
    raise exception 'Keep each note under 500 characters.' using errcode = '22023';
  end if;

  return v_row;
end;
$$;

revoke execute on function site.check_registration(uuid, jsonb, boolean)
  from public, anon, authenticated, service_role;

-- Counts one more try from an address, and refuses the 61st in an hour. A
-- whole group signs up on the same church wifi, so it's more than a message
-- gets. Each thing people can do is counted apart.
create function site.count_try(p_ip_hash text, p_what text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Send a hash of the sender''s address, never the address.' using errcode = '22023';
  end if;

  v_key := encode(sha256(convert_to(p_ip_hash || ':' || p_what, 'UTF8')), 'hex');
  perform pg_advisory_xact_lock(hashtext('site.submit_registration'), hashtext(v_key));

  if (
    select count(*) from site.form_rate_limits r
    where r.ip_hash = v_key and r.created_at > now() - interval '1 hour'
  ) >= 60 then
    raise exception 'A lot of people just signed up from here. Try again in an hour.' using errcode = 'PT429';
  end if;

  insert into site.form_rate_limits (ip_hash) values (v_key);
end;
$$;

revoke execute on function site.count_try(text, text) from public, anon, authenticated, service_role;

-- Saves a sign-up for the site's server, which has already checked the form
-- and its bot protection. This checks the answers again.
--
-- Returns a status:
--   registered  a free event, and they have a spot
--   unpaid      saved, and they still have to say how they're paying
--   waitlisted  every spot is taken, so they're on the waitlist
--   already     this name and number signed up before
--   closed      this event isn't taking sign-ups
--
-- When there's something to pay, how_to_pay and a fresh key come with it.
-- The key only lets them say how they're paying, through
-- site.choose_payment(). `already` looks the same whether or not they've
-- paid, since anyone could type someone else's name and number.
create or replace function site.submit_registration(p_event_id uuid, p_answers jsonb, p_ip_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new site.registrations;
  v_old site.registrations;
  v_signups site.event_signups;
  v_state text;
  v_free boolean;
  v_status site.registration_status;
  v_key text;
begin
  if p_ip_hash is null or p_ip_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Send a hash of the sender''s address, never the address.' using errcode = '22023';
  end if;
  v_new := site.check_registration(p_event_id, p_answers, false);

  -- One at a time for each event, so nobody signs up as the last spot goes.
  select * into v_signups from site.event_signups s where s.event_id = p_event_id for update;
  v_state := site.signup_state(p_event_id);
  if v_state is null or v_state = 'closed' then
    return jsonb_build_object('status', 'closed');
  end if;

  if v_new.is_minor and v_signups.min_age >= 18 then
    raise exception 'This one is for people 18 and older.' using errcode = '22023';
  end if;

  perform site.count_try(p_ip_hash, 'registration');

  v_free := v_signups.price_cents is null and v_signups.how_to_pay is null;
  select * into v_old from site.registrations r where r.status <> 'cancelled' and site.same_person(r, v_new);

  if v_old.id is not null then
    -- They never said how they'd pay, and the spots have gone since.
    if v_old.status = 'unpaid' and v_state = 'full' then
      update site.registrations r set status = 'waitlisted' where r.id = v_old.id;
      return jsonb_build_object('status', 'waitlisted');
    end if;
    if v_old.status = 'waitlisted' then
      return jsonb_build_object('status', 'waitlisted');
    end if;
    if v_free then
      return jsonb_build_object('status', 'already');
    end if;
    v_status := v_old.status;
  else
    v_status := case when v_state = 'full' then 'waitlisted' when v_free then 'registered' else 'unpaid' end;
    insert into site.registrations (
      event_id, first_name, last_name, phone, email, is_minor, guardian_name, guardian_phone, guardian_agreed,
      emergency_name, emergency_phone, food_note, other_note, status
    ) values (
      v_new.event_id, v_new.first_name, v_new.last_name, v_new.phone, v_new.email, v_new.is_minor,
      v_new.guardian_name, v_new.guardian_phone, v_new.guardian_agreed,
      v_new.emergency_name, v_new.emergency_phone, v_new.food_note, v_new.other_note, v_status
    ) returning * into v_new;
    if v_status <> 'unpaid' then
      return jsonb_build_object('status', v_status);
    end if;
  end if;

  v_key := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  update site.registrations r
  set pay_key_hash = encode(sha256(convert_to(v_key, 'UTF8')), 'hex')
  where r.id = coalesce(v_old.id, v_new.id);

  return jsonb_build_object(
    'status', case when v_old.id is null then 'unpaid' else 'already' end,
    'how_to_pay', v_signups.how_to_pay,
    'key', v_key
  );
end;
$$;

-- Saves how someone says they're paying, for the site's server. Saying
-- they've paid, or that they'll bring cash, gives them a spot when there is
-- one. It works until the event starts, even after sign-ups close, since
-- they signed up in time. They can change their mind until an owner has
-- seen the money.
--
-- Returns a status:
--   registered  they have a spot
--   waitlisted  the last spot went first. If they'd paid, an owner sees it.
--   closed      the event has started or is off, or the key is no good
create function site.choose_payment(p_key text, p_method site.pay_method, p_payer_name text, p_ip_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payer text := nullif(btrim(p_payer_name, E' \t\r\n'), '');
  v_hash text;
  v_event_id uuid;
  v_spots integer;
  v_row site.registrations;
  v_status site.registration_status;
begin
  if p_method is null then
    raise exception 'Choose how you''re paying.' using errcode = '22023';
  end if;
  if p_method = 'cash' then
    v_payer := null;
  elsif v_payer is null or char_length(v_payer) > 80 then
    raise exception 'Add the name on the account it came from.' using errcode = '22023';
  end if;

  perform site.count_try(p_ip_hash, 'payment');

  v_hash := encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex');
  select r.event_id into v_event_id
  from site.registrations r
  join site.events e on e.id = r.event_id
  where r.pay_key_hash = v_hash and e.status = 'published' and e.starts_at > now();
  if not found then
    return jsonb_build_object('status', 'closed');
  end if;

  -- Locked first, so two people can't both take the last spot.
  select s.spots into v_spots from site.event_signups s where s.event_id = v_event_id for update;
  select * into v_row from site.registrations r where r.pay_key_hash = v_hash for update;
  if v_row.id is null or v_row.status = 'cancelled' then
    return jsonb_build_object('status', 'closed');
  end if;
  if v_row.paid_at is not null then
    return jsonb_build_object('status', v_row.status);
  end if;

  v_status := case
    when v_row.status <> 'unpaid' then v_row.status
    when v_spots is not null and (
      select count(*) from site.registrations r where r.event_id = v_event_id and r.status = 'registered'
    ) >= v_spots then 'waitlisted'
    else 'registered'
  end;

  update site.registrations r
  set status = v_status,
      pay_method = p_method,
      payer_name = v_payer,
      said_paid_at = case when p_method <> 'cash' then now() end
  where r.id = v_row.id;

  return jsonb_build_object('status', v_status);
end;
$$;

revoke execute on function site.choose_payment(text, site.pay_method, text, text) from public, anon, authenticated;
grant execute on function site.choose_payment(text, site.pay_method, text, text) to service_role;

-- Refuses anyone but an owner who has entered their two-step code, if they have one.
create function site.require_owner()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select public.has_role('owner')) then
    raise exception 'Only an owner can change a sign-up.' using errcode = '42501';
  end if;
  perform public.require_aal2();
end;
$$;

revoke execute on function site.require_owner() from public, anon, authenticated, service_role;

-- Locks a sign-up and its event's settings, in that order everywhere, so two
-- owners, or an owner and the site, can't both give out the last spot.
create function site.lock_registration(p_id uuid)
returns site.registrations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event_id uuid;
  v_row site.registrations;
begin
  select r.event_id into v_event_id from site.registrations r where r.id = p_id;
  perform 1 from site.event_signups s where s.event_id = v_event_id for update;
  select * into v_row from site.registrations r where r.id = p_id for update;
  if not found then
    raise exception 'That sign-up doesn''t exist.' using errcode = 'P0002';
  end if;
  return v_row;
end;
$$;

revoke execute on function site.lock_registration(uuid) from public, anon, authenticated, service_role;

-- Refuses when an event has no spot left to give.
create function site.require_spot(p_event_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_spots integer;
begin
  select s.spots into v_spots from site.event_signups s where s.event_id = p_event_id;
  if v_spots is not null and (
    select count(*) from site.registrations r where r.event_id = p_event_id and r.status = 'registered'
  ) >= v_spots then
    raise exception 'All % spots are taken.', v_spots using errcode = '55000';
  end if;
end;
$$;

revoke execute on function site.require_spot(uuid) from public, anon, authenticated, service_role;

-- Moves someone: gives them a spot, takes it back, or cancels them. Going
-- back to unpaid forgets that they said they'd paid. A cancelled person
-- keeps the day their money came in, so whoever pays them back can see it.
create or replace function site.set_registration_status(p_id uuid, p_status site.registration_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row site.registrations;
begin
  perform site.require_owner();
  if p_status is null then
    raise exception 'Choose a status.' using errcode = '22023';
  end if;

  v_row := site.lock_registration(p_id);
  if v_row.status = p_status then
    return;
  end if;

  if p_status = 'registered' then
    perform site.require_spot(v_row.event_id);
  end if;

  if v_row.status = 'cancelled' and exists (
    select 1 from site.registrations r
    where r.id <> v_row.id and r.status <> 'cancelled' and site.same_person(r, v_row)
  ) then
    raise exception 'They signed up again, so use that sign-up instead.' using errcode = '55000';
  end if;

  update site.registrations r
  set status = p_status,
      paid_at = case when p_status in ('registered', 'cancelled') then r.paid_at end,
      said_paid_at = case when p_status <> 'unpaid' then r.said_paid_at end,
      cancelled_at = case when p_status = 'cancelled' then now() end,
      updated_by = auth.uid()
  where r.id = p_id;
end;
$$;

-- An owner saw someone's money, or takes that back. Seeing it gives them a
-- spot if they didn't have one. Taking it back leaves them their spot.
create function site.set_registration_paid(p_id uuid, p_paid boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row site.registrations;
begin
  perform site.require_owner();
  if p_paid is null then
    raise exception 'Say whether they paid.' using errcode = '22023';
  end if;

  v_row := site.lock_registration(p_id);
  if v_row.status = 'cancelled' then
    raise exception 'This sign-up is cancelled. Put them back first.' using errcode = '55000';
  end if;
  if (v_row.paid_at is not null) = p_paid then
    return;
  end if;
  if p_paid and v_row.status <> 'registered' then
    perform site.require_spot(v_row.event_id);
  end if;

  update site.registrations r
  set status = 'registered',
      paid_at = case when p_paid then now() end,
      updated_by = auth.uid()
  where r.id = p_id;
end;
$$;

revoke execute on function site.set_registration_paid(uuid, boolean) from public, anon, service_role;
grant execute on function site.set_registration_paid(uuid, boolean) to authenticated;

-- An owner signs someone up by hand, whether or not the form is open. They
-- get a spot if there's one left, or a place on the waitlist.
create function site.add_registration(p_event_id uuid, p_answers jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new site.registrations;
  v_id uuid;
begin
  perform site.require_owner();
  v_new := site.check_registration(p_event_id, p_answers, true);

  perform 1 from site.event_signups s where s.event_id = p_event_id for update;
  if not found then
    raise exception 'That event doesn''t take sign-ups.' using errcode = 'P0002';
  end if;

  insert into site.registrations (
    event_id, first_name, last_name, phone, email, is_minor, guardian_name, guardian_phone, guardian_agreed,
    emergency_name, emergency_phone, food_note, other_note, status, updated_by
  ) values (
    v_new.event_id, v_new.first_name, v_new.last_name, v_new.phone, v_new.email, v_new.is_minor,
    v_new.guardian_name, v_new.guardian_phone, v_new.guardian_agreed,
    v_new.emergency_name, v_new.emergency_phone, v_new.food_note, v_new.other_note,
    (
      select case
        when s.spots is null or s.spots > (
          select count(*) from site.registrations r where r.event_id = p_event_id and r.status = 'registered'
        ) then 'registered'
        else 'waitlisted'
      end::site.registration_status
      from site.event_signups s where s.event_id = p_event_id
    ),
    auth.uid()
  ) returning id into v_id;
  return v_id;
exception
  when unique_violation then
    raise exception 'Someone with that name and phone number is already on the list.' using errcode = '55000';
end;
$$;

revoke execute on function site.add_registration(uuid, jsonb) from public, anon, service_role;
grant execute on function site.add_registration(uuid, jsonb) to authenticated;

-- An owner fixes a name, a number, or any other answer.
create function site.update_registration(p_id uuid, p_answers jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row site.registrations;
  v_new site.registrations;
begin
  perform site.require_owner();
  v_row := site.lock_registration(p_id);
  v_new := site.check_registration(v_row.event_id, p_answers, true);

  update site.registrations r
  set first_name = v_new.first_name,
      last_name = v_new.last_name,
      phone = v_new.phone,
      email = v_new.email,
      is_minor = v_new.is_minor,
      guardian_name = v_new.guardian_name,
      guardian_phone = v_new.guardian_phone,
      guardian_agreed = v_new.guardian_agreed,
      emergency_name = v_new.emergency_name,
      emergency_phone = v_new.emergency_phone,
      food_note = v_new.food_note,
      other_note = v_new.other_note,
      updated_by = auth.uid()
  where r.id = p_id;
exception
  when unique_violation then
    raise exception 'Someone with that name and phone number is already on the list.' using errcode = '55000';
end;
$$;

revoke execute on function site.update_registration(uuid, jsonb) from public, anon, service_role;
grant execute on function site.update_registration(uuid, jsonb) to authenticated;
