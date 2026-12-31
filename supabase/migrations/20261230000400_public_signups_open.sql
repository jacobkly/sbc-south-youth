-- An event whose sign-ups are switched off doesn't need them, so the site
-- says nothing about signing up. One that needed them until its last day,
-- or until it started, still says they're closed.
create or replace function site.public_signups()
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
  where e.status = 'published' and s.is_open
  order by e.starts_at, e.id;
$$;
