-- Pins, distances, places, the quiz and its part in the score. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(38);

create function pg_temp.id(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid;
$$;
create function pg_temp.sign_in(n integer) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.area(area text) returns smallint language sql as $$
  select id from public.localities where name = area;
$$;
create function pg_temp.person(n integer, name text, area text default 'Saket') returns void language sql as $$
  insert into auth.users (id, email) values (pg_temp.id(n), n || '@example.com');
  insert into public.profiles (id, first_name, gender, occupation, college, completed_at)
    values (pg_temp.id(n), name, 'woman', 'student', 'College', now());
  insert into public.profile_private (id, date_of_birth) values (pg_temp.id(n), '2004-03-09');
  insert into public.lifestyle (id, sleep, food, smoking, drinking, cleanliness, guests, languages)
    values (pg_temp.id(n), 'early', 'veg', 'no', 'no', 'tidy', 'rarely', '{Hindi}');
  insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to)
    values (pg_temp.id(n), 'need', 'Delhi NCR', array[pg_temp.area(area)], 10000, 15000, current_date + 30, '{woman}');
$$;
create function pg_temp.post(n integer, area text, lat double precision default null, lng double precision default null,
  kind text default 'have') returns text language sql as $$
  select public.post_room(pg_temp.id(n), kind, 'Sunny room', null, 12000, null, array[pg_temp.area(area)],
    case kind when 'have' then 'private' end, case kind when 'have' then 3 end::smallint, '{woman}', current_date + 10,
    '{}', '{}', lat, lng);
$$;
create function pg_temp.answer(n integer, wake text, noise text, pets text, bills text) returns void language sql as $$
  insert into public.quiz_answers (id, wake, bed, home_days, noise, music, cooking, weekends, pets, bills)
  values (pg_temp.id(n), wake, 'middle', 'some', noise, 'low', 'sometimes', 'mix', pets, bills);
$$;

-- Fixed positions, so that the numbers below don't depend on the real map.
update public.localities set lat = 28.5, lng = 77.2 where name = 'Saket';
update public.localities set lat = 28.6, lng = 77.2 where name = 'Hauz Khas';
insert into public.places (city, kind, name, lat, lng) values ('Delhi NCR', 'college', 'Test College', 28.55, 77.2);

select pg_temp.person(1, 'Asha');
select pg_temp.person(2, 'Bina');
select pg_temp.person(3, 'Chitra');

select ok((select bool_and(lat between 28.1 and 29 and lng between 76.8 and 77.8) from public.localities), 'every area is on the map');
select ok((select bool_and(lat between 28.1 and 29 and lng between 76.6 and 77.8) from public.places), 'and every place');
select is(round(private.km(28.5, 77.2, 28.6, 77.2), 1), 11.1, 'a tenth of a degree north is 11 km');
select is(round(private.km(28.5, 77.2, 28.5, 77.3), 1), 9.8, 'and east a little less');

-- Pins.
set local role authenticated;
select pg_temp.sign_in(1);
select is(pg_temp.post(101, 'Saket', 28.51234, 77.20456), 'saved', 'Asha puts a pin on her room');
select results_eq($$ select lat, lng from public.my_rooms() $$, $$ values (28.512, 77.205) $$, 'which is rounded');
select is(pg_temp.post(102, 'Hauz Khas'), 'saved', 'a pin is not needed');
select is(pg_temp.post(103, 'Saket', 28.9, 77.2), 'far', 'and must be near the area');
select is(pg_temp.post(103, 'Saket', 28.5), 'far', 'and complete');
select throws_ok($$ select pg_temp.post(103, 'Saket', 28.5, 77.2, 'need') $$, '23514', null, 'and only for a flat');
select is(pg_temp.post(101, 'Saket'), 'saved', 'she takes the pin away');
select is((select lat from public.room(pg_temp.id(101))), null, 'and it is gone');

-- Distances.
select pg_temp.sign_in(2);
select results_eq($$ select distance from public.find_rooms(p_sort => 'near') $$, $$ values (0.0), (11.1) $$, 'without a place, from the areas Bina chose');
update public.preferences set place_id = (select id from public.places where name = 'Test College') where id = pg_temp.id(2);
select results_eq($$ select distinct distance from public.find_rooms() $$, $$ values (5.6) $$, 'with one, from there');
select throws_ok($$ insert into public.places (city, kind, name, lat, lng) values ('Delhi NCR', 'metro', 'Mine', 1, 1) $$, '42501', null, 'nobody adds places');
select throws_ok($$ update public.preferences set place_id = -1 where id = auth.uid() $$, '23503', null, 'or picks one that isn''t there');
select pg_temp.sign_in(3);
select is_empty($$ select 1 from public.preferences where place_id is not null $$, 'nobody sees someone else''s place');

-- The quiz.
reset role;
select is(private.pets_fit('have', 'no'), 0::numeric, 'pets clash with no pets');
select is(private.pets_fit('fine', 'no'), 1::numeric, 'and nothing else does');
set local role authenticated;
select pg_temp.sign_in(1);
select throws_ok($$ select private.pets_fit('a', 'b') $$, '42501', null, 'the parts are closed');
select is((select score from public.discover() where first_name = 'Bina'), 100, 'the same profiles score 100');
select lives_ok($$ select pg_temp.answer(1, 'early', 'quiet', 'no', 'equal') $$, 'Asha takes the quiz');
select throws_ok($$ select pg_temp.answer(2, 'early', 'quiet', 'no', 'equal') $$, '42501', null, 'only for herself');
select throws_ok($$ update public.quiz_answers set noise = 'any' $$, '23514', null, 'with real answers');
select results_eq($$ select score, has_quiz, quiz is null from public.discover() where first_name = 'Bina' $$, $$ values (100, false, true) $$, 'one quiz changes no score');
select pg_temp.sign_in(2);
select results_eq($$ select score, has_quiz, quiz is null from public.discover() where first_name = 'Asha' $$, $$ values (100, true, true) $$, 'Bina sees that Asha took it, not her answers');
select is_empty($$ select 1 from public.quiz_answers $$, 'nor in the table');
select pg_temp.answer(2, 'late', 'lively', 'have', 'usage');
select is((select quiz ->> 'noise' from public.discover() where first_name = 'Asha'), 'quiet', 'she does after her own');
select ok((select not quiz ? 'id' and not quiz ? 'updated_at' from public.discover() where first_name = 'Asha'), 'and nothing but answers');
-- Quiz: (0 + 1 + 1 + 1 + 0 + 0.5) / 6 = 0.5833. Lifestyle: (1 + 0.5833) / 2 = 0.7917. Rhythm: (0 + 2 + 1) / 5 = 0.6.
select results_eq($$ select lifestyle_score, schedule_score, cleanliness_score from public.discover() where first_name = 'Asha' $$, $$ values (79, 60, 100) $$, 'the parts');
-- 21 × 0.7917 + 7 × 0.6 + 7 + 25 + 20 + 15 + 5 = 92.8
select is((select score from public.discover() where first_name = 'Asha'), 93, 'and the score');
select is((select score from public.discover() where first_name = 'Chitra'), 100, 'Chitra has not taken it');
select is((select score from public.room_person(pg_temp.id(1))), 93, 'the same through a room');
select pg_temp.sign_in(1);
select is((select score from public.discover() where first_name = 'Bina'), 93, 'and from the other side');
delete from public.quiz_answers;
select is((select score from public.discover() where first_name = 'Bina'), 100, 'taking the answers back undoes it');
select pg_temp.sign_in(2);
select isnt_empty($$ select 1 from public.quiz_answers $$, 'Bina still has hers');

-- Visitors.
reset role;
set local role anon;
select throws_ok($$ select * from public.places $$, '42501', null, 'visitors see no places');
select throws_ok($$ select * from public.quiz_answers $$, '42501', null, 'and no answers');

select * from finish();
rollback;
