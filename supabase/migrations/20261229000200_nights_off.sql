-- Weeks with no youth, like a holiday. A site editor turns a Friday off in
-- the portal, and the site's calendar, the next Friday, and the calendar
-- feed all leave it out. Every other week is on, so only the ones off are kept.

create table site.nights_off (
  id uuid primary key default gen_random_uuid(),
  night date not null unique,
  created_by uuid default auth.uid() references public.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table site.nights_off is
  'Dates with no youth. Site editors add and remove them. The site reads site.public_nights_off().';

alter table site.nights_off enable row level security;

revoke all on table site.nights_off from public, anon, authenticated, service_role;
grant select, delete on table site.nights_off to authenticated;
grant insert (night) on table site.nights_off to authenticated;

create policy "Site editors manage nights off"
  on site.nights_off for all
  to authenticated
  using ((select public.has_role('site_editor')))
  with check ((select public.has_role('site_editor')));

create trigger set_updated_at
  before update on site.nights_off
  for each row execute function public.set_updated_at();

-- New Year's Day, which the site already showed as off. It goes in before the
-- log's trigger, since nobody turned it off in the portal.
insert into site.nights_off (night) values ('2027-01-01');

create trigger log_activity
  after insert or delete on site.nights_off
  for each row execute function public.log_activity('site', 'night_off', 'night', 'night');

-- What the public site leaves out. It goes back a month, since the calendar
-- shows the whole of this one.
create function site.public_nights_off()
returns table (night date)
language sql
stable
security definer
set search_path = ''
as $$
  select n.night
  from site.nights_off n
  where n.night >= (now() at time zone 'America/Los_Angeles')::date - 31
  order by n.night;
$$;

revoke execute on function site.public_nights_off() from public, anon, authenticated;
grant execute on function site.public_nights_off() to service_role;
