-- Event sign-ups. Saying how you're paying gives you a spot, an owner checks
-- the money later, and the last spot never goes twice. Only owners read any
-- of it, and it's all gone 60 days after the event.
begin;

create extension if not exists pgtap with schema extensions;

select plan(112);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-4000-8000-00000000a801', 'owner@example.test', '{"full_name": "Test Owner"}'),
  ('00000000-0000-4000-8000-00000000a802', 'editor@example.test', '{"full_name": "Site Editor"}');

update public.users set roles = '{owner}' where id = '00000000-0000-4000-8000-00000000a801';
update public.users set roles = '{site_editor,site_messages,attendance,finance_viewer}'
where id = '00000000-0000-4000-8000-00000000a802';

delete from site.registrations;
delete from site.event_signups;
delete from site.form_rate_limits;
delete from public.activity_log where entity_type in ('registration', 'event_signup');

insert into site.events (id, slug, title, starts_at, ends_at, status) values
  ('00000000-0000-4000-8000-00000000e801', 'test-camp', 'Test Camp', now() + interval '30 days', now() + interval '32 days', 'published'),
  ('00000000-0000-4000-8000-00000000e802', 'test-draft', 'Test Draft', now() + interval '30 days', now() + interval '32 days', 'draft'),
  ('00000000-0000-4000-8000-00000000e803', 'test-started', 'Test Started', now() - interval '1 day', now() + interval '1 day', 'published'),
  ('00000000-0000-4000-8000-00000000e804', 'test-past', 'Test Past', now() - interval '63 days', now() - interval '61 days', 'published'),
  ('00000000-0000-4000-8000-00000000e805', 'test-recent', 'Test Recent', now() - interval '61 days', now() - interval '59 days', 'published'),
  ('00000000-0000-4000-8000-00000000e806', 'test-free', 'Test Free', now() + interval '30 days', now() + interval '31 days', 'published');

insert into site.event_signups (event_id, is_open, spots, price_cents, how_to_pay) values
  ('00000000-0000-4000-8000-00000000e801', true, 2, 4000, 'Send it to the fake account.'),
  ('00000000-0000-4000-8000-00000000e802', true, 2, 4000, null),
  ('00000000-0000-4000-8000-00000000e803', true, 2, 4000, null);
-- Free, with no limit and none of the extra questions.
insert into site.event_signups (event_id, is_open, spots, ask_emergency, ask_food, ask_other) values
  ('00000000-0000-4000-8000-00000000e806', true, null, false, false, false);

-- Good answers for a student, with anything else on top.
create function pg_temp.answers(p_first text, p_more jsonb default '{}')
returns jsonb language sql as $$
  select jsonb_build_object(
    'first_name', p_first, 'last_name', 'Example', 'phone', '555-555-0101', 'is_minor', true,
    'guardian_name', 'Parent Example', 'guardian_phone', '555-555-0102', 'guardian_agreed', true,
    'emergency_name', 'Aunt Example', 'emergency_phone', '555-555-0103'
  ) || p_more;
$$;

create function pg_temp.sign_up(p_first text, p_more jsonb default '{}', p_event text default 'e801', p_hash text default repeat('a', 64))
returns jsonb language sql as $$
  select site.submit_registration(('00000000-0000-4000-8000-00000000' || p_event)::uuid, pg_temp.answers(p_first, p_more), p_hash);
$$;

-- The latest key each person's browser was given.
create temp table keys (first_name text primary key, key text);

create function pg_temp.sign_up_with_key(p_first text, p_more jsonb default '{}')
returns text language sql as $$
  insert into keys select p_first, pg_temp.sign_up(p_first, p_more) ->> 'key'
  on conflict (first_name) do update set key = excluded.key
  returning key;
$$;

create function pg_temp.pay(p_first text, p_method text, p_payer text default null, p_hash text default repeat('a', 64))
returns text language sql as $$
  select site.choose_payment((select key from keys where first_name = p_first), p_method::site.pay_method, p_payer, p_hash)
    ->> 'status';
$$;

create function pg_temp.id_of(p_first text)
returns uuid language sql security definer as $$
  select id from site.registrations where first_name = p_first order by created_at desc limit 1;
$$;

-- Who can reach what.

select ok((select relrowsecurity from pg_class where oid = 'site.registrations'::regclass), 'registrations has RLS on');
select ok((select relrowsecurity from pg_class where oid = 'site.event_signups'::regclass), 'event_signups has RLS on');
select ok(
  not has_table_privilege('service_role', 'site.registrations', 'select')
    and not has_table_privilege('service_role', 'site.event_signups', 'select'),
  'the secret key can''t read either table'
);
select ok(
  not has_table_privilege('authenticated', 'site.registrations', 'insert')
    and not has_any_column_privilege('authenticated', 'site.registrations', 'update'),
  'nobody writes a sign-up directly'
);
select ok(
  not has_function_privilege('authenticated', 'site.submit_registration(uuid, jsonb, text)', 'execute')
    and has_function_privilege('service_role', 'site.submit_registration(uuid, jsonb, text)', 'execute'),
  'only the site''s server signs people up'
);
select ok(
  not has_function_privilege('authenticated', 'site.public_signups()', 'execute')
    and has_function_privilege('service_role', 'site.public_signups()', 'execute'),
  'only the site''s server reads the public settings'
);
select ok(
  not has_function_privilege('authenticated', 'site.choose_payment(text, site.pay_method, text, text)', 'execute')
    and has_function_privilege('service_role', 'site.choose_payment(text, site.pay_method, text, text)', 'execute'),
  'only the site''s server saves how someone pays'
);
select ok(
  not has_function_privilege('service_role', 'site.set_registration_status(uuid, site.registration_status)', 'execute')
    and not has_function_privilege('service_role', 'site.set_registration_paid(uuid, boolean)', 'execute')
    and not has_function_privilege('service_role', 'site.add_registration(uuid, jsonb)', 'execute')
    and not has_function_privilege('service_role', 'site.update_registration(uuid, jsonb)', 'execute'),
  'the secret key can''t change a sign-up'
);
select ok(
  not has_function_privilege('service_role', 'site.prune_registrations()', 'execute')
    and not has_function_privilege('authenticated', 'site.prune_registrations()', 'execute'),
  'only the nightly job prunes'
);

-- What the site shows.

select set_eq(
  $$ select event_id::text, state, spots from site.public_signups() $$,
  $$ values
    ('00000000-0000-4000-8000-00000000e801', 'open', 2),
    ('00000000-0000-4000-8000-00000000e803', 'closed', 2),
    ('00000000-0000-4000-8000-00000000e806', 'open', null) $$,
  'the site sees published events only, and a started one is closed'
);
select ok(
  (select pg_get_function_result('site.public_signups()'::regprocedure)) !~ 'pay',
  'the site never gets how to pay before someone signs up'
);

-- Signing up.

select matches(pg_temp.sign_up_with_key('Ada'), '^[0-9a-f]{64}$', 'signing up gives their browser a key');
select results_eq(
  $$ select status::text, paid_at is null, said_paid_at is null, guardian_name from site.registrations where first_name = 'Ada' $$,
  $$ values ('unpaid', true, true, 'Parent Example') $$,
  'the answers are saved, and they have no spot yet'
);
select is_empty(
  $$ select 1 from site.registrations r join keys k on r::text like '%' || k.key || '%' $$,
  'the key itself is never saved'
);
select is(
  pg_temp.sign_up(' ADA ', '{"phone": "+1 (555) 555-0101"}') - 'key',
  '{"status": "already", "how_to_pay": "Send it to the fake account."}'::jsonb,
  'the same name and number is already on the list, and can still pay'
);
select is(pg_temp.pay('Ada', 'cash'), 'closed', 'a new key replaces the old one');
select is(pg_temp.sign_up('Ada', '{"phone": "555-555-0199"}') ->> 'status', 'unpaid', 'another number is another person');
delete from site.registrations where phone = '555-555-0199';
select is(
  pg_temp.sign_up('Ben', '{"is_minor": false, "guardian_name": "Someone", "guardian_phone": "nope"}') ->> 'status',
  'unpaid',
  'an adult signs up without a parent'
);
select is(
  (select guardian_name from site.registrations where first_name = 'Ben'), null,
  'nothing about an adult''s parent is kept'
);
do $$ begin perform pg_temp.sign_up('Gia', '{"food_note": " No peanuts ", "other_note": "  "}'); end $$;
select results_eq(
  $$ select food_note, other_note from site.registrations where first_name = 'Gia' $$,
  $$ values ('No peanuts'::text, null::text) $$,
  'the optional notes are saved trimmed, and a blank one is left out'
);
delete from site.registrations where first_name = 'Gia';

select throws_ok($$ select pg_temp.sign_up('') $$, '22023', 'Add a first and last name.', 'a name is needed');
select throws_ok($$ select pg_temp.sign_up(repeat('x', 81)) $$, '22023', 'Keep each name under 80 characters.', 'names have a limit');
select throws_ok(
  $$ select pg_temp.sign_up('Cal', '{"phone": "555-0101"}') $$, '22023',
  'Add a phone number with its area code.', 'a phone number needs its area code'
);
select throws_ok(
  $$ select pg_temp.sign_up('Cal', '{"phone": null}') $$, '22023',
  'Add a phone number with its area code.', 'a phone number is needed'
);
select throws_ok(
  $$ select pg_temp.sign_up('Cal', '{"email": "nope"}') $$, '22023', 'That email doesn''t look right.', 'a bad email is refused'
);
select throws_ok($$ select pg_temp.sign_up('Cal', '{"is_minor": null}') $$, '22023', 'Choose an age.', 'an age is needed');
select throws_ok(
  $$ select pg_temp.sign_up('Cal', '{"guardian_phone": ""}') $$, '22023',
  'Add a parent or guardian''s name and phone number.', 'a student needs a parent''s number'
);
select throws_ok(
  $$ select pg_temp.sign_up('Cal', '{"guardian_agreed": "true"}') $$, '22023',
  'A parent or guardian has to say yes first.', 'a parent has to have said yes'
);
select throws_ok(
  $$ select pg_temp.sign_up('Cal', '{"emergency_name": ""}') $$, '22023',
  'Add an emergency contact''s name and phone number.', 'an emergency contact is needed'
);
select throws_ok(
  $$ select pg_temp.sign_up('Cal', jsonb_build_object('food_note', repeat('x', 501))) $$, '22023',
  'Keep each note under 500 characters.', 'the food note has a limit'
);
select throws_ok(
  $$ select pg_temp.sign_up('Cal', jsonb_build_object('other_note', repeat('x', 501))) $$, '22023',
  'Keep each note under 500 characters.', 'so does the other one'
);
select throws_ok(
  $$ select pg_temp.sign_up('Cal', '{}', 'e801', '203.0.113.9') $$, '22023',
  'Send a hash of the sender''s address, never the address.', 'a raw address is refused'
);

select is(pg_temp.sign_up('Cal', '{}', 'e802') ->> 'status', 'closed', 'a draft event takes nobody');
select is(pg_temp.sign_up('Cal', '{}', 'e803') ->> 'status', 'closed', 'an event that''s started takes nobody');
select is(pg_temp.sign_up('Cal', '{}', 'e804') ->> 'status', 'closed', 'an event without sign-ups takes nobody');

update site.event_signups set closes_on = (now() at time zone 'America/Los_Angeles')::date - 1
where event_id = '00000000-0000-4000-8000-00000000e801';
select is(pg_temp.sign_up('Cal') ->> 'status', 'closed', 'nobody signs up after the last day');
update site.event_signups set closes_on = (now() at time zone 'America/Los_Angeles')::date
where event_id = '00000000-0000-4000-8000-00000000e801';
select is(pg_temp.sign_up('Cal') ->> 'status', 'unpaid', 'the last day itself still counts');
update site.event_signups set is_open = false where event_id = '00000000-0000-4000-8000-00000000e801';
select is(pg_temp.sign_up('Dee') ->> 'status', 'closed', 'turning sign-ups off stops them');
select is(
  (select count(*)::int from site.public_signups() where event_id = '00000000-0000-4000-8000-00000000e801'), 0,
  'and the site stops saying it needs them'
);
update site.event_signups set is_open = true, min_age = 18 where event_id = '00000000-0000-4000-8000-00000000e801';
select throws_ok(
  $$ select pg_temp.sign_up('Dee') $$, '22023', 'This one is for people 18 and older.', 'an adults-only event turns students away'
);
update site.event_signups set min_age = 15 where event_id = '00000000-0000-4000-8000-00000000e801';

-- One address gets 60 an hour, apart from the message form's five.
delete from site.form_rate_limits;
insert into site.form_rate_limits (ip_hash)
select encode(sha256(convert_to(repeat('b', 64) || ':registration', 'UTF8')), 'hex') from generate_series(1, 60);
select throws_ok(
  $$ select pg_temp.sign_up('Dee', '{}', 'e801', repeat('b', 64)) $$, 'PT429',
  'A lot of people just signed up from here. Try again in an hour.', 'the 61st in an hour is refused'
);
select is(pg_temp.sign_up('Dee') ->> 'status', 'unpaid', 'another address isn''t held back');
select lives_ok(
  $$ select site.submit_message('visit', '{"name": "Test", "email": "test@example.test"}', repeat('b', 64), 'production') $$,
  'sign-ups don''t use up the message limit'
);

select results_eq(
  $$ select pg_temp.sign_up('Fern', '{"emergency_name": "", "food_note": "No nuts", "other_note": "Hi"}', 'e806') $$,
  $$ values ('{"status": "registered"}'::jsonb) $$,
  'a free event gives a spot right away'
);
select results_eq(
  $$ select emergency_name, emergency_phone, food_note, other_note from site.registrations where first_name = 'Fern' $$,
  $$ values (null::text, null::text, null::text, null::text) $$,
  'answers to questions it doesn''t ask aren''t kept'
);
select is(
  pg_temp.sign_up('Fern', '{}', 'e806'), '{"status": "already"}'::jsonb, 'a free event has nothing to pay a second time either'
);

-- Saying how they're paying.

do $$ begin
  perform pg_temp.sign_up_with_key(n) from unnest(array['Ada', 'Ben', 'Cal', 'Dee', 'Fay']) n where n <> 'Ben';
  perform pg_temp.sign_up_with_key('Ben', '{"is_minor": false}');
end $$;

select throws_ok($$ select pg_temp.pay('Ben', null) $$, '22023', 'Choose how you''re paying.', 'a way to pay is needed');
select throws_ok(
  $$ select pg_temp.pay('Ben', 'zelle', ' ') $$, '22023',
  'Add the name on the account it came from.', 'an app payment needs a name to look for'
);
select throws_ok(
  $$ select pg_temp.pay('Ben', 'cash', null, '203.0.113.9') $$, '22023',
  'Send a hash of the sender''s address, never the address.', 'a raw address is refused here too'
);
select is(pg_temp.pay('Nobody', 'cash'), 'closed', 'no key does nothing');

select is(pg_temp.pay('Ben', 'cash', 'Ignored'), 'registered', 'paying cash later gives a spot');
select results_eq(
  $$ select status::text, pay_method::text, payer_name, said_paid_at is null, paid_at is null
     from site.registrations where first_name = 'Ben' $$,
  $$ values ('registered', 'cash', null::text, true, true) $$,
  'and they still owe it'
);
select is(pg_temp.pay('Cal', 'cash_app', ' Parent Example '), 'registered', 'saying they paid gives a spot');
select results_eq(
  $$ select status::text, pay_method::text, payer_name, said_paid_at is not null, paid_at is null
     from site.registrations where first_name = 'Cal' $$,
  $$ values ('registered', 'cash_app', 'Parent Example', true, true) $$,
  'and an owner still has to check it'
);
select is(pg_temp.pay('Cal', 'cash'), 'registered', 'they can change their mind');
select is((select said_paid_at from site.registrations where first_name = 'Cal'), null, 'which takes back saying they paid');
do $$ begin perform pg_temp.pay('Cal', 'cash_app', 'Parent Example'); end $$;

select is(
  (select state from site.public_signups() where event_id = '00000000-0000-4000-8000-00000000e801'), 'full',
  'the site says it''s full'
);
select is(pg_temp.pay('Ada', 'zelle', 'Parent Example'), 'waitlisted', 'paying after the last spot went is a place on the waitlist');
select ok(
  (select said_paid_at is not null from site.registrations where first_name = 'Ada'), 'an owner still sees that they paid'
);
select is(pg_temp.sign_up('Dee'), '{"status": "waitlisted"}'::jsonb, 'someone who never paid joins the waitlist too');
select is(pg_temp.sign_up('Eve'), '{"status": "waitlisted"}'::jsonb, 'a full event is a waitlist, with nothing to pay yet');
select is(pg_temp.sign_up('Cal') ->> 'status', 'already', 'someone with a spot still hears they''re on the list');

update site.event_signups set is_open = false where event_id = '00000000-0000-4000-8000-00000000e801';
select is(pg_temp.pay('Fay', 'cash'), 'waitlisted', 'someone who signed up in time can finish after sign-ups close');
update site.event_signups set is_open = true where event_id = '00000000-0000-4000-8000-00000000e801';

insert into site.registrations (event_id, first_name, last_name, phone, is_minor, status, pay_key_hash) values
  ('00000000-0000-4000-8000-00000000e803', 'Late', 'Example', '555-555-0101', false, 'unpaid',
    encode(sha256(convert_to('late', 'UTF8')), 'hex'));
insert into keys values ('Late', 'late');
select is(pg_temp.pay('Late', 'cash'), 'closed', 'nobody pays once the event has started');

insert into site.form_rate_limits (ip_hash)
select encode(sha256(convert_to(repeat('c', 64) || ':payment', 'UTF8')), 'hex') from generate_series(1, 60);
select throws_ok(
  $$ select pg_temp.pay('Ada', 'cash', null, repeat('c', 64)) $$, 'PT429', null, 'keys can''t be guessed all day'
);

select throws_ok(
  $$ insert into site.registrations (event_id, first_name, last_name, phone, is_minor, status, said_paid_at)
     values ('00000000-0000-4000-8000-00000000e801', 'Odd', 'Example', '555-555-0101', false, 'registered', now()) $$,
  '23514', null, 'nobody has said they paid without saying how'
);
select is_empty(
  $$ select 1 from public.activity_log where entity_type = 'registration' $$,
  'what people do on the site isn''t a leader''s activity'
);

set local role authenticated;

-- An editor with every role but owner.
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000a802", "role": "authenticated"}', true);

select is_empty($$ select 1 from site.registrations $$, 'only owners read sign-ups');
select is_empty($$ select 1 from site.event_signups $$, 'only owners read the settings');
select throws_ok(
  $$ insert into site.event_signups (event_id, spots) values ('00000000-0000-4000-8000-00000000e805', 5) $$,
  '42501', null, 'only owners set up sign-ups'
);
select throws_ok(
  $$ select site.set_registration_status(pg_temp.id_of('Ben'), 'registered') $$,
  '42501', 'Only an owner can change a sign-up.', 'only owners give a spot'
);
select throws_ok(
  $$ select site.set_registration_paid(pg_temp.id_of('Ben'), true) $$,
  '42501', 'Only an owner can change a sign-up.', 'only owners mark someone paid'
);
select throws_ok(
  $$ select site.add_registration('00000000-0000-4000-8000-00000000e801', pg_temp.answers('Ida')) $$,
  '42501', 'Only an owner can change a sign-up.', 'only owners sign someone up by hand'
);
select throws_ok(
  $$ select site.update_registration(pg_temp.id_of('Ben'), pg_temp.answers('Ida')) $$,
  '42501', 'Only an owner can change a sign-up.', 'only owners fix a sign-up'
);
select is_empty(
  $$ select 1 from public.activity_log where entity_type in ('registration', 'event_signup') $$,
  'only owners see sign-ups in Activity'
);

-- As an owner.
select set_config('request.jwt.claims', '{"sub": "00000000-0000-4000-8000-00000000a801", "role": "authenticated"}', true);

select is((select count(*)::int from site.registrations), 8, 'an owner reads every sign-up');
select lives_ok(
  $$ insert into site.event_signups (event_id, spots) values ('00000000-0000-4000-8000-00000000e805', 5) $$,
  'an owner sets up sign-ups'
);
select is(
  (select updated_by from site.event_signups where event_id = '00000000-0000-4000-8000-00000000e805'),
  '00000000-0000-4000-8000-00000000a801'::uuid, 'the settings name who saved them'
);
select lives_ok($$ select site.set_registration_paid(pg_temp.id_of('Ben'), true) $$, 'an owner marks someone paid');
select results_eq(
  $$ select status::text, paid_at is not null, updated_by from site.registrations where first_name = 'Ben' $$,
  $$ values ('registered', true, '00000000-0000-4000-8000-00000000a801'::uuid) $$,
  'the money is in, and their spot stays theirs'
);
select throws_ok(
  $$ select site.set_registration_paid(pg_temp.id_of('Ada'), true) $$,
  '55000', 'All 2 spots are taken.', 'marking someone paid can''t go over the limit'
);
select throws_ok(
  $$ select site.set_registration_status(pg_temp.id_of('Dee'), 'registered') $$,
  '55000', 'All 2 spots are taken.', 'neither can giving them a spot'
);
select throws_ok(
  $$ update site.event_signups set spots = 1 where event_id = '00000000-0000-4000-8000-00000000e801' $$,
  '22023', 'People already have 2 spots, so there can''t be fewer.', 'spots can''t drop below who has one'
);

select lives_ok($$ select site.set_registration_status(pg_temp.id_of('Ben'), 'cancelled') $$, 'an owner cancels a sign-up');
select results_eq(
  $$ select status::text, paid_at is not null, cancelled_at is not null from site.registrations where first_name = 'Ben' $$,
  $$ values ('cancelled', true, true) $$,
  'a cancelled sign-up still shows they paid'
);
select throws_ok(
  $$ select site.set_registration_paid(pg_temp.id_of('Ben'), false) $$,
  '55000', 'This sign-up is cancelled. Put them back first.', 'a cancelled sign-up''s payment stays as it was'
);

reset role;
select is(
  (select state from site.public_signups() where event_id = '00000000-0000-4000-8000-00000000e801'), 'full',
  'a spot that opens waits for the waitlist'
);
set local role authenticated;

select lives_ok($$ select site.set_registration_status(pg_temp.id_of('Ada'), 'registered') $$, 'an owner gives it out');
select results_eq(
  $$ select status::text, said_paid_at is not null, paid_at is null from site.registrations where first_name = 'Ada' $$,
  $$ values ('registered', true, true) $$,
  'giving a spot doesn''t say the money came'
);
select throws_ok(
  $$ select site.set_registration_status(pg_temp.id_of('Ben'), 'registered') $$,
  '55000', 'All 2 spots are taken.', 'a freed spot that''s gone is gone'
);
select lives_ok($$ select site.set_registration_status(pg_temp.id_of('Cal'), 'unpaid') $$, 'a payment nobody can find takes the spot back');
select is(
  (select said_paid_at from site.registrations where first_name = 'Cal'), null, 'and they haven''t said they paid anymore'
);
select lives_ok($$ select site.set_registration_paid(pg_temp.id_of('Eve'), true) $$, 'someone waiting can be marked paid');
select lives_ok($$ select site.set_registration_paid(pg_temp.id_of('Eve'), false) $$, 'which can be undone');
select results_eq(
  $$ select status::text, paid_at is null from site.registrations where first_name = 'Eve' $$,
  $$ values ('registered', true) $$,
  'undoing it leaves them their spot'
);

-- Signing someone up by hand, and fixing one.

update site.event_signups set is_open = false where event_id = '00000000-0000-4000-8000-00000000e801';
select lives_ok(
  $$ select site.add_registration('00000000-0000-4000-8000-00000000e801',
       pg_temp.answers('Ida', '{"emergency_name": "", "emergency_phone": ""}')) $$,
  'an owner adds someone after sign-ups close, without an emergency contact'
);
select is((select status::text from site.registrations where first_name = 'Ida'), 'waitlisted', 'with no spot left, they wait');
update site.event_signups set spots = null where event_id = '00000000-0000-4000-8000-00000000e801';
select lives_ok(
  $$ select site.add_registration('00000000-0000-4000-8000-00000000e801', pg_temp.answers('Jon')) $$, 'an owner adds another'
);
select results_eq(
  $$ select status::text, paid_at is null, updated_by from site.registrations where first_name = 'Jon' $$,
  $$ values ('registered', true, '00000000-0000-4000-8000-00000000a801'::uuid) $$,
  'with no limit there''s always a spot'
);
select throws_ok(
  $$ select site.add_registration('00000000-0000-4000-8000-00000000e801', pg_temp.answers('jon')) $$,
  '55000', 'Someone with that name and phone number is already on the list.', 'nobody goes on twice'
);
select throws_ok(
  $$ select site.add_registration('00000000-0000-4000-8000-00000000e804', pg_temp.answers('Jon')) $$,
  'P0002', 'That event doesn''t take sign-ups.', 'an event without sign-ups takes nobody by hand either'
);
select throws_ok(
  $$ select site.add_registration('00000000-0000-4000-8000-00000000e801', pg_temp.answers('Kai', '{"emergency_phone": ""}')) $$,
  '22023', 'Add an emergency contact''s name and phone number.', 'half an emergency contact is no use'
);
select lives_ok(
  $$ select site.update_registration(pg_temp.id_of('Ida'), pg_temp.answers('Ida', '{"phone": "555-555-0144", "food_note": "No nuts"}')) $$,
  'an owner fixes a number'
);
select results_eq(
  $$ select phone, food_note, emergency_name, status::text from site.registrations where first_name = 'Ida' $$,
  $$ values ('555-555-0144', 'No nuts', 'Aunt Example', 'waitlisted') $$,
  'and only their answers change'
);
select throws_ok(
  $$ select site.update_registration(pg_temp.id_of('Ida'), pg_temp.answers('Jon')) $$,
  '55000', 'Someone with that name and phone number is already on the list.', 'a fix can''t make two of someone'
);
select throws_ok(
  $$ select site.update_registration(pg_temp.id_of('Late'), pg_temp.answers('Late', '{"phone": "1"}')) $$,
  '22023', 'Add a phone number with its area code.', 'a fix is checked like any other answer'
);

delete from site.registrations where first_name in ('Ben', 'Dee');
select set_eq(
  $$ select first_name from site.registrations where first_name in ('Ben', 'Dee') $$, array['Dee'],
  'only a cancelled sign-up can be deleted'
);

select ok(
  exists (select 1 from public.activity_log where entity_type = 'registration' and action = 'registration.updated')
    and exists (select 1 from public.activity_log where action = 'registration.deleted')
    and exists (select 1 from public.activity_log where action = 'event_signup.created'),
  'an owner sees sign-up changes in Activity'
);
select is_empty(
  $$ select 1 from public.activity_log
     where entity_type in ('registration', 'event_signup')
       and (entity_name is not null or changes::text ~* 'example|555|fake account|pay') $$,
  'Activity never says who signed up or how to pay'
);

reset role;
select set_config('request.jwt.claims', '', true);

-- The nightly cleanup.
insert into site.registrations (event_id, first_name, last_name, phone, is_minor, emergency_name, emergency_phone) values
  ('00000000-0000-4000-8000-00000000e804', 'Old', 'Example', '555-555-0101', false, 'Aunt', '555-555-0103'),
  ('00000000-0000-4000-8000-00000000e805', 'Recent', 'Example', '555-555-0101', false, 'Aunt', '555-555-0103');
select is(site.prune_registrations(), 1, 'sign-ups go 60 days after the event ends');
select ok(
  exists (select 1 from site.registrations where first_name = 'Recent')
    and not exists (select 1 from site.registrations where first_name = 'Old'),
  'newer ones stay'
);
select ok(
  exists (select 1 from cron.job where jobname = 'prune-registrations' and command = 'select site.prune_registrations()'),
  'the cleanup runs every night'
);

select * from finish();
rollback;
