-- Nights with no youth. Site editors turn them off and on, and the public
-- site gets the dates through a function only the secret key can call.
begin;

create extension if not exists pgtap with schema extensions;

select plan(16);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000b901', 'editor@example.test', '{"full_name": "Site Editor"}'),
  ('00000000-0000-4000-8000-00000000b902', 'messages@example.test', '{"full_name": "Messages Person"}');
update public.users set roles = '{site_editor}' where id = '00000000-0000-4000-8000-00000000b901';
update public.users set roles = '{site_messages,attendance,finance_viewer}'
where id = '00000000-0000-4000-8000-00000000b902';

delete from site.nights_off;
delete from public.activity_log where entity_type = 'night_off';
insert into site.nights_off (night) values
  ((now() at time zone 'America/Los_Angeles')::date - 40),
  ((now() at time zone 'America/Los_Angeles')::date - 7);

-- Who can reach what.
select ok((select relrowsecurity from pg_class where oid = 'site.nights_off'::regclass), 'nights_off has RLS on');
select ok(not has_table_privilege('anon', 'site.nights_off', 'select'), 'anon can''t read it');
select ok(not has_table_privilege('service_role', 'site.nights_off', 'select'), 'the secret key can''t read the table');
select ok(not has_table_privilege('authenticated', 'site.nights_off', 'update'), 'nobody edits a night, only adds and removes');
select ok(has_function_privilege('service_role', 'site.public_nights_off()', 'execute'), 'the site can ask for the dates');
select ok(not has_function_privilege('anon', 'site.public_nights_off()', 'execute'), 'anon can''t');
select ok(not has_function_privilege('authenticated', 'site.public_nights_off()', 'execute'), 'signed-in people can''t');

-- A site editor.
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000b901", "role": "authenticated", "aal": "aal2"}', true);
set local role authenticated;
select lives_ok($$ insert into site.nights_off (night) values ('2030-01-04') $$, 'a site editor turns a night off');
select throws_ok($$ insert into site.nights_off (night) values ('2030-01-04') $$, '23505', null, 'a night is only off once');
select throws_ok(
  $$ insert into site.nights_off (night, created_by) values ('2030-01-11', null) $$, '42501', null,
  'nobody picks who turned it off'
);
select results_eq(
  $$ select action, entity_name from public.activity_log where entity_type = 'night_off' and actor_id is not null $$,
  $$ values ('night_off.created', '2030-01-04') $$, 'Activity says which night'
);

-- Everyone else.
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000b902", "role": "authenticated", "aal": "aal2"}', true);
select is_empty($$ select 1 from site.nights_off $$, 'other roles see none');
select throws_ok($$ insert into site.nights_off (night) values ('2030-01-11') $$, '42501', null, 'and can''t turn one off');
delete from site.nights_off where night = '2030-01-04';

reset role;
select set_config('request.jwt.claims', '', true);
set local role service_role;
select results_eq(
  $$ select night from site.public_nights_off() $$,
  $$ values ((now() at time zone 'America/Los_Angeles')::date - 7), ('2030-01-04'::date) $$,
  'the site gets the last month''s and the coming ones, so nobody else removed one'
);

reset role;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000b901", "role": "authenticated", "aal": "aal2"}', true);
set local role authenticated;
delete from site.nights_off where night = '2030-01-04';
select is_empty($$ select 1 from site.nights_off where night = '2030-01-04' $$, 'a site editor turns it back on');
select ok(
  exists (select 1 from public.activity_log where action = 'night_off.deleted' and entity_name = '2030-01-04'),
  'and Activity says so'
);

select * from finish();
rollback;
