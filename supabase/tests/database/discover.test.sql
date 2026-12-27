-- Who may see whom, how scores come out, and what swipes allow. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(57);

create function pg_temp.id(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid;
$$;
create function pg_temp.sign_in(n integer) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.area(area text) returns smallint language sql as $$
  select id from public.localities where name = area;
$$;
-- Adds a finished profile. Everyone starts out as a good fit for person 1.
create function pg_temp.person(n integer, name text, gender text default 'woman', open_to text[] default '{woman}',
  flat text default 'need', areas text[] default '{Saket}', low integer default 10000, high integer default 15000,
  days integer default 30, food text default 'veg', smoking text default 'no', work text default 'student',
  years integer default 21, demo boolean default false) returns void language sql as $$
  insert into auth.users (id, email) values (pg_temp.id(n), n || '@example.com');
  insert into public.profiles (id, first_name, gender, occupation, college, job_title, completed_at, is_demo, photo_path)
    values (pg_temp.id(n), name, gender, work, 'College', 'Job', now(), demo, pg_temp.id(n) || '/1.jpg');
  insert into public.profile_private (id, last_name, date_of_birth)
    values (pg_temp.id(n), 'Secret', (now() at time zone 'Asia/Kolkata')::date - make_interval(years => years));
  insert into public.lifestyle (id, sleep, food, smoking, drinking, cleanliness, guests, languages)
    values (pg_temp.id(n), 'early', food, smoking, 'no', 'tidy', 'rarely', '{Hindi}');
  insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to)
    values (pg_temp.id(n), flat, 'Delhi NCR', (select array_agg(pg_temp.area(a)) from unnest(areas) a), low, high,
      (now() at time zone 'Asia/Kolkata')::date + days, open_to);
  insert into storage.objects (bucket_id, name) values ('profile-photos', pg_temp.id(n) || '/1.jpg');
$$;

select pg_temp.person(1, 'Asha', open_to => '{woman,other}');
select pg_temp.person(2, 'Twin');
select pg_temp.person(3, 'Man', gender => 'man');
select pg_temp.person(4, 'WantsMen', open_to => '{man}');
select pg_temp.person(5, 'TooLate', days => 91);
select pg_temp.person(6, 'JustInTime', days => 90);
select pg_temp.person(7, 'Mixed', areas => '{Hauz Khas}', low => 12000, high => 18000, food => 'egg', smoking => 'outside', work => 'professional', years => 28);
select pg_temp.person(8, 'Opposite', areas => '{Rohini}', low => 40000, high => 50000, food => 'nonveg', smoking => 'yes', work => 'professional');
select pg_temp.person(9, 'Sample', gender => 'man', open_to => '{man}', demo => true);
select pg_temp.person(10, 'Unfinished');
update public.profiles set completed_at = null where id = pg_temp.id(10);
select pg_temp.person(11, 'HasFlat', flat => 'have');
select pg_temp.person(12, 'Tester', gender => 'man', open_to => '{man}', flat => 'have');
insert into private.testers values (pg_temp.id(12));

-- The scoring parts on their own.
select is(private.closeness('early', 'late', '{early,flexible,late}'), 0::numeric, 'opposite habits score 0');
select is(round(private.closeness('early', 'flexible', '{early,flexible,late}'), 2), 0.50, 'neighbouring habits score a half');
select is(private.food_fit('veg', 'nonveg'), 0::numeric, 'vegetarian and non-vegetarian clash');
select is(private.food_fit('jain', 'veg'), 0.5, 'jain and vegetarian can work');
select is(private.food_fit('egg', 'jain'), private.food_fit('jain', 'egg'), 'food works the same both ways');
select is(private.budget_fit(10000, 15000, 12000, 18000), 0.6, 'the plan''s budget example gives 0.6');
select is(private.budget_fit(10000, 15000, 16000, 18000), 0::numeric, 'budgets that never meet score 0');
select is(private.budget_fit(12000, 12000, 10000, 15000), 1::numeric, 'one fixed amount inside the range fits fully');
select is((select count(*)::integer from (values ('veg'), ('egg'), ('nonveg'), ('vegan'), ('jain')) a (x), (values ('veg'), ('egg'), ('nonveg'), ('vegan'), ('jain')) b (y)
  where private.food_fit(x, y) is null), 0, 'every pair of foods has a score');

-- Asha's deck.
set local role authenticated;
select pg_temp.sign_in(1);
select results_eq($$ select first_name from public.discover() order by 1 $$, array['HasFlat', 'JustInTime', 'Mixed', 'Opposite', 'Twin'],
  'shows only people who fit in both directions, are finished and move in around the same time');
select is((select score from public.discover() where first_name = 'Twin'), 100, 'the same answers score 100');
-- 21 × 0.8333 + 7 + 7 + 25 × 0.6 + 20 × 0.7 + 15 × 0.5 + 5 × 0.5 = 70.5
select is((select score from public.discover() where first_name = 'Mixed'), 71, 'a mixed pair gives the expected score');
select results_eq($$ select lifestyle_score, budget_score, location_score, food_score, occupation_score from public.discover() where first_name = 'Mixed' $$,
  $$ values (83, 60, 70, 50, 50) $$, 'and the expected parts');
-- 21 × 0.6667 + 7 + 7 + 0 + 20 × 0.3 + 0 + 5 × 0.5 = 36.5
select is((select score from public.discover() where first_name = 'Opposite'), 37, 'a poor pair scores low');
select is((select first_name from public.discover() order by score limit 1), 'Opposite', 'the lowest score is the poor pair');
select ok((select bool_and(score <= before) from (select score, lag(score, 1, 100) over () as before from public.discover()) s), 'best match first');
select is((select age from public.discover() where first_name = 'Mixed'), 28, 'shows the age');
select unalike((select string_agg(to_jsonb(d)::text, '') from public.discover() d), '%Secret%', 'never sends a last name');
select unalike((select string_agg(to_jsonb(d)::text, '') from public.discover() d), '%date_of_birth%', 'never sends a date of birth');
select is((select count(*)::integer from public.discover(1)), 1, 'respects the limit');
select is((select count(*)::integer from public.discover(-5)), 1, 'a silly limit does no harm');

-- Photos follow the same rules.
select results_eq($$ select count(*)::integer from storage.objects where bucket_id = 'profile-photos' $$, array[6], 'sees photos of the five people and her own');
select is_empty($$ select 1 from storage.objects where name like pg_temp.id(4) || '%' $$, 'not of someone who isn''t open to her');

-- Direct access stays closed.
select results_eq($$ select first_name from public.profiles $$, array['Asha'], 'still reads only her own row directly');
select throws_ok($$ select * from private.testers $$, '42501', null, 'cannot read the testers');
select throws_ok($$ select private.can_meet(pg_temp.id(2)) $$, '42501', null, 'cannot ask who someone else may meet');
select throws_ok($$ update public.profiles set is_demo = true $$, '42501', null, 'cannot mark a profile as a sample');
select throws_ok($$ insert into public.swipes (swiper_id, target_id, action) values (auth.uid(), pg_temp.id(2), 'key') $$, '42501', null, 'cannot write swipes directly');

-- Filters.
select lives_ok($$ insert into public.filters (id, no_smoking) values (auth.uid(), true) $$, 'saves filters');
select results_eq($$ select first_name from public.discover() order by 1 $$, array['HasFlat', 'JustInTime', 'Twin'], 'no smokers');
select lives_ok($$ update public.filters set no_smoking = false, nearby_only = true, age_min = 25 $$, 'changes filters');
select results_eq($$ select first_name from public.discover() $$, array['Mixed'], 'nearby and 25 or older');
select lives_ok($$ update public.filters set nearby_only = false, age_min = 18, flat = 'have' $$, 'filters by flat');
select results_eq($$ select first_name from public.discover() $$, array['HasFlat'], 'only people who have a flat');
select lives_ok($$ update public.filters set flat = null, occupation = 'professional', veg_only = true $$, 'filters by work and food');
select is_empty($$ select 1 from public.discover() $$, 'nobody left is not an error');
select lives_ok($$ update public.filters set occupation = null, veg_only = false $$, 'clears filters');

-- Swipes.
select is(public.swipe(pg_temp.id(2), 'key'), 'saved', 'sends a key');
select is(public.swipe(pg_temp.id(2), 'pass'), 'already', 'cannot decide twice');
select is(public.swipe(pg_temp.id(3), 'key'), 'unavailable', 'cannot swipe on someone she may not meet');
select is(public.swipe(pg_temp.id(1), 'key'), 'unavailable', 'cannot swipe on herself');
select is(public.swipe(pg_temp.id(8), 'pass'), 'saved', 'skips someone');
select is(public.swipe(pg_temp.id(6), 'super', '  Same college!  '), 'saved', 'sends a super key');
select is(public.swipe(pg_temp.id(7), 'super'), 'super_used', 'only one super key a day');
select throws_ok($$ select public.swipe(pg_temp.id(7), 'like') $$, '22023', null, 'refuses unknown actions');
select results_eq($$ select first_name from public.discover() order by 1 $$, array['HasFlat', 'Mixed'], 'nobody she decided about comes back');

-- The other side.
select pg_temp.sign_in(6);
select results_eq($$ select first_name, super_note from public.discover(1) $$, $$ values ('Asha', 'Same college!') $$, 'the super key and its note arrive, on top');
select pg_temp.sign_in(2);
select is_empty($$ select 1 from public.discover() where sent_super $$, 'a normal key stays secret');
select is_empty($$ select 1 from public.swipes $$, 'cannot look up who swiped');

-- Someone skipped comes back after 30 days, but only if they changed something.
reset role;
update public.swipes set created_at = now() - interval '31 days' where target_id = pg_temp.id(8);
alter table public.profiles disable trigger touch;
alter table public.lifestyle disable trigger touch;
alter table public.preferences disable trigger touch;
update public.profiles set updated_at = now() - interval '40 days' where id = pg_temp.id(8);
update public.lifestyle set updated_at = now() - interval '40 days' where id = pg_temp.id(8);
update public.preferences set updated_at = now() - interval '40 days' where id = pg_temp.id(8);
set local role authenticated;
select pg_temp.sign_in(1);
select is_empty($$ select 1 from public.discover() where first_name = 'Opposite' $$, 'an unchanged profile stays away');
reset role;
update public.lifestyle set updated_at = now() where id = pg_temp.id(8);
set local role authenticated;
select isnt_empty($$ select 1 from public.discover() where first_name = 'Opposite' $$, 'a changed profile comes back');

-- Samples are for testers only.
select pg_temp.sign_in(12);
select isnt_empty($$ select 1 from public.discover() where is_demo $$, 'a tester sees sample people');
select is(public.swipe(pg_temp.id(9), 'key'), 'saved', 'and can swipe on them');
select lives_ok($$ select public.restart_samples() $$, 'can start the samples again');
select is(public.count_sample_swipes(), 0, 'which forgets those swipes');

-- A visitor who is not signed in.
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select * from public.discover() $$, '42501', null, 'visitors cannot discover');
select throws_ok($$ select public.swipe(pg_temp.id(2), 'key') $$, '42501', null, 'visitors cannot swipe');

select * from finish();
rollback;
