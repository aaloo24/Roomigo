-- The founder dashboard: who may see it, and whether it counts right. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(42);

create function pg_temp.id(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid;
$$;
create function pg_temp.sign_in(n integer) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
-- Noon in India, some days ago, so that no test depends on the time of day.
create function pg_temp.ago(days integer) returns timestamptz language sql stable as $$
  select ((now() at time zone 'Asia/Kolkata')::date - days + time '12:00') at time zone 'Asia/Kolkata';
$$;
create function pg_temp.today() returns date language sql stable as $$ select (now() at time zone 'Asia/Kolkata')::date $$;
create function pg_temp.person(n integer, joined integer, finished boolean default true, work text default 'student', demo boolean default false)
returns void language sql as $$
  insert into auth.users (id, email, created_at, last_sign_in_at)
    values (pg_temp.id(n), n || '@example.com', pg_temp.ago(joined), case when not demo then now() end);
  insert into public.profiles (id, first_name, gender, occupation, college, job_title, completed_at, is_demo)
    select pg_temp.id(n), 'P' || n, 'woman', work, 'College', 'Job', pg_temp.ago(joined), demo where finished;
  insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to)
    select pg_temp.id(n), 'need', 'Delhi NCR', array[id], 10000, 15000, current_date + 30, '{woman}'
    from public.localities where name = 'Saket' and finished;
$$;

-- Five people joined 10 days ago, and one of them never finished. Two joined 40 days ago. One is a sample.
select pg_temp.person(1, 10);
select pg_temp.person(2, 10);
select pg_temp.person(3, 10, true, 'professional');
select pg_temp.person(4, 10);
select pg_temp.person(5, 10, false);
select pg_temp.person(6, 40);
select pg_temp.person(7, 40);
select pg_temp.person(8, 10, true, 'student', true);
insert into private.admins values (pg_temp.id(6));
insert into auth.users (id, email) values (pg_temp.id(9), '9@example.com'); -- typed an address and never signed in

-- 1 and 2 match and chat. 1 and 3 match in silence. 4 only skips. 6 and 7 matched long ago. 1 also matches the sample.
insert into public.swipes (swiper_id, target_id, action, created_at) values
  (pg_temp.id(1), pg_temp.id(2), 'key', pg_temp.ago(9)), (pg_temp.id(2), pg_temp.id(1), 'key', pg_temp.ago(9)),
  (pg_temp.id(1), pg_temp.id(3), 'key', now()), (pg_temp.id(3), pg_temp.id(1), 'super', now()),
  (pg_temp.id(4), pg_temp.id(1), 'pass', pg_temp.ago(1)),
  (pg_temp.id(6), pg_temp.id(7), 'key', pg_temp.ago(39)), (pg_temp.id(7), pg_temp.id(6), 'key', pg_temp.ago(39)),
  (pg_temp.id(1), pg_temp.id(8), 'key', now()), (pg_temp.id(8), pg_temp.id(1), 'key', now());
create function pg_temp.match(a integer, b integer) returns uuid language sql as $$
  select id from public.matches where user_a = pg_temp.id(a) and user_b = pg_temp.id(b);
$$;
update public.matches set created_at = pg_temp.ago(9) where id = pg_temp.match(1, 2);
update public.matches set created_at = pg_temp.ago(39) where id = pg_temp.match(6, 7);
insert into public.messages (id, match_id, sender_id, body, created_at) values
  (gen_random_uuid(), pg_temp.match(1, 2), pg_temp.id(1), 'Hi', pg_temp.ago(8)),
  (gen_random_uuid(), pg_temp.match(1, 2), pg_temp.id(2), 'Hello', now()),
  (gen_random_uuid(), pg_temp.match(1, 2), pg_temp.id(1), 'Chai?', now()),
  (gen_random_uuid(), pg_temp.match(1, 8), pg_temp.id(1), 'Hi sample', now());
delete from private.activity;
insert into private.activity (user_id, day) values
  (pg_temp.id(1), pg_temp.today() - 10), (pg_temp.id(1), pg_temp.today() - 9), (pg_temp.id(1), pg_temp.today() - 3),
  (pg_temp.id(2), pg_temp.today() - 10), (pg_temp.id(2), pg_temp.today() - 9), (pg_temp.id(2), pg_temp.today() - 5),
  (pg_temp.id(6), pg_temp.today() - 40), (pg_temp.id(6), pg_temp.today() - 10);

-- Who may look.
set local role anon;
select throws_ok($$ select public.founder_stats() $$, '42501', null, 'visitors get nothing');
select throws_ok($$ select public.mark_active() $$, '42501', null, 'visitors are not counted as active');
set local role authenticated;
select pg_temp.sign_in(1);
select throws_ok($$ select public.founder_stats() $$, '42501', 'Only for admins', 'members get nothing');
select throws_ok($$ select public.set_alert_rule('match', 5, 1) $$, '42501', 'Only for admins', 'members cannot change alerts');
select throws_ok($$ select * from private.activity $$, '42501', null, 'members cannot read who was active');
select throws_ok($$ select * from private.members $$, '42501', null, 'or the list of members');
select throws_ok($$ select * from private.alert_rules $$, '42501', null, 'or the alert limits');
select throws_ok($$ select * from private.group_counts(30, false) $$, '42501', null, 'or call the helper');

-- Opening the app.
select lives_ok($$ select public.mark_active() $$, 'opening the app counts');
select lives_ok($$ select public.mark_active() $$, 'opening it again is fine');
select pg_temp.sign_in(5);
select public.mark_active();
reset role;
select is((select count(*)::integer from private.activity where user_id = pg_temp.id(5)), 0,
  'nothing is noted before someone has confirmed their age');
select is((select count(*)::integer from private.activity where user_id = pg_temp.id(1) and day = pg_temp.today()), 1,
  'and counts once a day');

-- What the admin sees.
set local role authenticated;
select pg_temp.sign_in(6);
create temporary table stats as select public.founder_stats(30) as s, public.founder_stats(30, true) as samples;
create function pg_temp.card(name text) returns integer language sql as $$
  select (s #>> array['cards', name])::integer from stats;
$$;
create function pg_temp.all_of(name text) returns numeric language sql as $$
  select (g ->> name)::numeric from stats, jsonb_array_elements(s -> 'groups') g where g ->> 'kind' = 'all';
$$;
create function pg_temp.of(who text, name text) returns numeric language sql as $$
  select (g ->> name)::numeric from stats, jsonb_array_elements(s -> 'groups') g where g ->> 'name' = who;
$$;
select is(pg_temp.card('users'), 7, 'counts people who signed in, without samples');
select is((select (samples #>> '{cards,users}')::integer from stats), 8, 'and with them when asked');
select is(pg_temp.card('new_users'), 5, 'new users of the last 30 days');
select is(pg_temp.card('new_users_before'), 2, 'and of the 30 days before');
select is(pg_temp.card('profiles'), 6, 'finished profiles');
select is(pg_temp.card('swipes'), 2, 'swipes today, without the ones with a sample');
select is(pg_temp.card('swipes_before'), 1, 'swipes yesterday');
select is(pg_temp.card('matches'), 1, 'matches today');
select is(pg_temp.card('messages'), 2, 'messages today, without the one to a sample');
select is(pg_temp.all_of('joined') || '/' || pg_temp.all_of('finished') || '/' || pg_temp.all_of('swiped') || '/'
  || pg_temp.all_of('matched') || '/' || pg_temp.all_of('chatted'), '5/4/4/3/2', 'the way from joining to chatting');
select is(pg_temp.all_of('senders') || '/' || pg_temp.all_of('senders_matched'), '3/3', 'a skip is not a key');
select is(pg_temp.all_of('matches') || '/' || pg_temp.all_of('matches_chatted') || '/' || pg_temp.all_of('messages'), '2/1/3',
  'matches of the period, those with a message, and the messages');
select is(pg_temp.all_of('d1_joined') || '/' || pg_temp.all_of('d1_back'), '5/2', 'who came back the next day');
select is(pg_temp.all_of('d7_joined') || '/' || pg_temp.all_of('d7_back'), '5/1', 'after 7 days');
select is(pg_temp.all_of('d30_joined') || '/' || pg_temp.all_of('d30_back'), '2/1', 'after 30 days, only those who joined that long ago');
select is(pg_temp.all_of('hours_to_match'), 24::numeric,
  'the median time to a first match');
select is(pg_temp.all_of('hours_to_chat'), 48::numeric, 'and to a first chat');
select is(pg_temp.of('student', 'matches') || '/' || pg_temp.of('professional', 'matches'), '2/1', 'matches by group, each once');
select is(pg_temp.of('Delhi NCR', 'joined'), 4::numeric, 'and by city, once a city is chosen');

create function pg_temp.day(back integer, name text) returns integer language sql as $$
  select (d ->> name)::integer from stats, jsonb_array_elements(s -> 'series') d where d ->> 'day' = (pg_temp.today() - back)::text;
$$;
select is((select jsonb_array_length(s -> 'series') from stats), 30, 'one entry for every day');
select is(pg_temp.day(10, 'daily') || '/' || pg_temp.day(9, 'daily') || '/' || pg_temp.day(4, 'daily'), '3/2/0', 'people a day');
select is(pg_temp.day(4, 'weekly'), 3, 'people in the 7 days up to a day');
select is(pg_temp.day(11, 'profiles') || '/' || pg_temp.day(10, 'profiles'), '2/6', 'finished profiles add up');
select is(pg_temp.day(9, 'matches') || '/' || pg_temp.day(8, 'messages'), '1/1', 'matches and messages on their days');
select is((public.founder_stats(100000) ->> 'days')::integer, 90, 'the period has an end');

-- Alerts.
create function pg_temp.alert(name text) returns text language sql as $$
  select (a ->> 'part') || '/' || (a ->> 'whole') || ' ' || (a ->> 'lowest') || '% ' || (a ->> 'few')
  from jsonb_array_elements(public.founder_stats(7) -> 'alerts') a where a ->> 'metric' = name;
$$;
select is(pg_temp.alert('onboarding'), '4/5 50% 20', 'an alert carries its counts and limits, over 30 days');
select lives_ok($$ select public.set_alert_rule('chat', 60, 2) $$, 'an admin changes a limit');
select is(pg_temp.alert('chat'), '1/2 60% 2', 'and it is used');
select throws_ok($$ select public.set_alert_rule('chat', 101, 2) $$, '23514', null, 'a limit over 100% is refused');
select throws_ok($$ select public.set_alert_rule('other', 10, 2) $$, '22023', null, 'and so is an unknown metric');

select * from finish();
rollback;
