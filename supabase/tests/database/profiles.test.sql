-- Signs in as different people and tries to read and change each other's data. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'asha@example.com'),
  ('00000000-0000-0000-0000-00000000000b', 'bilal@example.com');

create function pg_temp.sign_in(who text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', who, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.area(area text) returns smallint language sql as $$
  select id from public.localities where name = area;
$$;

-- Every table in the public schema is protected, including ones added later.
select is_empty(
  $$ select relname from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity $$,
  'every public table has row level security');

-- Asha fills in a profile.
set local role authenticated;
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000a');

select lives_ok($$ insert into public.profiles (id, first_name, gender) values (auth.uid(), 'Asha', 'woman') $$, 'adds own profile');
select throws_ok($$ select public.complete_profile() $$, '23514', 'The profile is not finished', 'an unfinished profile cannot be completed');
select throws_ok($$ insert into public.profile_private (id, date_of_birth) values (auth.uid(), (now() at time zone 'Asia/Kolkata')::date - interval '18 years' + interval '1 day') $$,
  '23514', null, 'refuses someone who turns 18 tomorrow');
select lives_ok($$ insert into public.profile_private (id, last_name, date_of_birth) values (auth.uid(), 'Rao', (now() at time zone 'Asia/Kolkata')::date - interval '18 years') $$,
  'accepts someone who turns 18 today');
select throws_ok($$ update public.profiles set occupation = 'student' $$, '23514', null, 'a student needs a college');
select lives_ok($$ update public.profiles set occupation = 'student', college = 'Hindu College' $$, 'saves occupation');
select throws_ok($$ update public.profiles set completed_at = now() $$, '42501', null, 'cannot mark the profile complete directly');
select throws_ok($$ update public.profiles set photo_path = '00000000-0000-0000-0000-00000000000b/1.jpg' $$, '23514', null, 'cannot point at another person''s photo');
select throws_ok($$ insert into public.lifestyle (id, sleep, food, smoking, drinking, cleanliness, guests, languages) values (auth.uid(), 'early', 'veg', 'no', 'no', 'tidy', 'rarely', '{}') $$,
  '23514', null, 'needs at least one language');
select lives_ok($$ insert into public.lifestyle (id, sleep, food, smoking, drinking, cleanliness, guests, languages) values (auth.uid(), 'early', 'veg', 'no', 'no', 'tidy', 'rarely', '{Hindi}') $$, 'saves lifestyle');
select throws_ok($$ insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to) values (auth.uid(), 'need', 'Delhi NCR', '{32000}', 8000, 12000, current_date, '{woman}') $$,
  '23514', 'Unknown area for this city', 'refuses an unknown area');
select throws_ok($$ insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to) values (auth.uid(), 'need', 'Delhi NCR', array[pg_temp.area('Saket'), pg_temp.area('Saket')], 8000, 12000, current_date, '{woman}') $$,
  '23514', 'Unknown area for this city', 'refuses the same area twice');
select throws_ok($$ insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to) values (auth.uid(), 'need', 'Delhi NCR', array[pg_temp.area('Saket')], 12000, 8000, current_date, '{woman}') $$,
  '23514', null, 'refuses a budget the wrong way round');
select throws_ok($$ insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to) values (auth.uid(), 'have', 'Delhi NCR', array[pg_temp.area('Saket'), pg_temp.area('Dwarka')], 8000, 12000, current_date, '{woman}') $$,
  '23514', null, 'a flat is in one area');
select lives_ok($$ insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to) values (auth.uid(), 'need', 'Delhi NCR', array[pg_temp.area('Saket'), pg_temp.area('Dwarka')], 8000, 12000, current_date, '{woman}') $$, 'saves preferences');
select throws_ok($$ select public.complete_profile() $$, '23514', 'The profile is not finished', 'needs consent before completing');
select throws_ok($$ insert into public.consents (user_id, document, version, agreed_at) values (auth.uid(), 'privacy', '1', '2020-01-01') $$, '42501', null, 'cannot backdate consent');
select lives_ok($$ insert into public.consents (user_id, document, version) values (auth.uid(), 'privacy', '1') $$, 'records consent');
select throws_ok($$ delete from public.consents $$, '42501', null, 'cannot erase consent');
select throws_ok($$ update public.consents set version = '2' $$, '42501', null, 'cannot change consent');
select lives_ok($$ select public.complete_profile() $$, 'completes a finished profile');
select isnt((select completed_at from public.profiles), null, 'completion is recorded');
select throws_ok($$ update public.profiles set occupation = null $$, '23514', null, 'a complete profile stays complete');
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('profile-photos', auth.uid()::text || '/1.jpg') $$, 'adds own photo');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('profile-photos', auth.uid()::text || '/3.jpg') $$, '42501', null, 'cannot store extra files');

-- Bilal tries to reach Asha's data.
select pg_temp.sign_in('00000000-0000-0000-0000-00000000000b');
select is_empty($$ select 1 from public.profiles union all select 1 from public.profile_private union all select 1 from public.lifestyle
  union all select 1 from public.preferences union all select 1 from public.consents $$, 'sees none of another person''s rows');
select is_empty($$ select 1 from storage.objects where bucket_id = 'profile-photos' $$, 'sees no photo of another person');
select is_empty($$ update public.profiles set first_name = 'Hacked' returning id $$, 'changes no other profile');
select throws_ok($$ insert into public.profiles (id, first_name, gender) values ('00000000-0000-0000-0000-00000000000a', 'Fake', 'man') $$, '42501', null, 'cannot add a profile for someone else');
select throws_ok($$ insert into public.consents (user_id, document, version) values ('00000000-0000-0000-0000-00000000000a', 'privacy', '1') $$, '42501', null, 'cannot agree for someone else');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('profile-photos', '00000000-0000-0000-0000-00000000000a/2.jpg') $$, '42501', null, 'cannot upload for someone else');
select throws_ok($$ select * from public.waitlist $$, '42501', null, 'cannot read the waitlist');

-- A visitor who is not signed in.
reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select * from public.profiles $$, '42501', null, 'visitors cannot read profiles');
select throws_ok($$ select * from public.profile_private $$, '42501', null, 'visitors cannot read private details');
select throws_ok($$ select public.complete_profile() $$, '42501', null, 'visitors cannot complete a profile');
select is_empty($$ select 1 from storage.objects $$, 'visitors see no photos');

-- Deleting the account removes everything that belongs to it.
reset role;
delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is_empty($$ select 1 from public.profiles union all select 1 from public.profile_private union all select 1 from public.lifestyle
  union all select 1 from public.preferences union all select 1 from public.consents $$, 'deleting an account removes its rows');

select * from finish();
rollback;
