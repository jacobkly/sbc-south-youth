-- The Attendance role reads which Fridays had no youth, so the portal only
-- asks for a count on the ones that did. Site editors still turn them off.
create policy "Attendance reads nights off"
  on site.nights_off for select
  to authenticated
  using ((select public.has_role('attendance')));

comment on table site.nights_off is
  'Dates with no youth. Site editors add and remove them, and Attendance reads them. The site reads site.public_nights_off().';
