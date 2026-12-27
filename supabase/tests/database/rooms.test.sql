-- Room listings, who sees them, saving, asking and answering. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(75);

create function pg_temp.id(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid;
$$;
create function pg_temp.sign_in(n integer) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.person(n integer, name text, gender text default 'woman', demo boolean default false) returns void language sql as $$
  insert into auth.users (id, email) values (pg_temp.id(n), n || '@example.com');
  insert into public.profiles (id, first_name, gender, occupation, college, completed_at, is_demo, photo_path)
    values (pg_temp.id(n), name, gender, 'student', 'College', now(), demo, pg_temp.id(n) || '/1.jpg');
  insert into public.profile_private (id, last_name, date_of_birth) values (pg_temp.id(n), 'Secret', '2004-03-09');
  insert into public.lifestyle (id, sleep, food, smoking, drinking, cleanliness, guests, languages)
    values (pg_temp.id(n), 'early', 'veg', 'no', 'no', 'tidy', 'rarely', '{Hindi}');
  insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to)
    select pg_temp.id(n), 'have', 'Delhi NCR', array[id], 10000, 15000, current_date + 30, '{woman}'
    from public.localities where name = 'Saket';
  insert into storage.objects (bucket_id, name) values ('profile-photos', pg_temp.id(n) || '/1.jpg');
$$;
create function pg_temp.photo(person integer, n integer) returns text language sql as $$
  select pg_temp.id(person) || '/' || pg_temp.id(n) || '.jpg';
$$;
create function pg_temp.post(n integer, kind text default 'have', rent integer default 12000, area text default 'Saket',
  open_to text[] default '{woman}', amenities text[] default '{wifi}', photos text[] default '{}', title text default 'Sunny room')
returns text language sql as $$
  select public.post_room(pg_temp.id(n), kind, title, 'Nice', rent, case kind when 'have' then 20000 end,
    array(select id from public.localities where name = area), case kind when 'have' then 'private' end,
    case when kind <> 'need' then 3 end::smallint, open_to, current_date + 10, amenities, photos);
$$;
create function pg_temp.found(kind text default null) returns text language sql as $$
  select coalesce(string_agg(owner_name || ' ' || r.kind, ',' order by owner_name, r.kind), '') from public.find_rooms(p_kind => $1) r;
$$;

select pg_temp.person(1, 'Asha');
select pg_temp.person(2, 'Bina');
select pg_temp.person(3, 'Chitra');
select pg_temp.person(4, 'Dev', 'man');
select pg_temp.person(5, 'Admin');
select pg_temp.person(6, 'Sample', 'woman', true);
insert into private.admins values (pg_temp.id(5));
insert into storage.objects (bucket_id, name) values ('room-photos', pg_temp.photo(1, 501)), ('room-photos', pg_temp.photo(1, 502)),
  ('room-photos', pg_temp.photo(2, 503));

-- Publishing.
set local role authenticated;
select pg_temp.sign_in(1);
select is(pg_temp.post(101, photos => array[pg_temp.photo(1, 502), pg_temp.photo(1, 501)]), 'saved', 'Asha publishes a room');
select is(pg_temp.post(101, rent => 13000, amenities => '{ac,wifi}', photos => array[pg_temp.photo(1, 502), pg_temp.photo(1, 501)]), 'saved', 'and changes it');
select results_eq($$ select rent, amenities, photos[1], is_mine, is_open from public.my_rooms() $$,
  $$ select 13000, array['ac', 'wifi'], pg_temp.photo(1, 502), true, true $$, 'there is one, with the photos in order');
select throws_ok($$ select pg_temp.post(101, 'need') $$, '42501', null, 'the kind stays');
select throws_ok($$ select pg_temp.post(110, photos => array[pg_temp.photo(2, 503)]) $$, '23514', null, 'not with someone else''s photo');
select throws_ok($$ select pg_temp.post(110, photos => array['sample/one']) $$, '23514', null, 'or a sample picture');
select throws_ok($$ select pg_temp.post(110, photos => array[pg_temp.photo(1, 599)]) $$, '23514', null, 'or one that was never uploaded');
select throws_ok($$ select pg_temp.post(110, amenities => '{pool}') $$, '23514', null, 'or an unknown amenity');
select throws_ok($$ select pg_temp.post(110, area => 'Nowhere') $$, '23514', null, 'or without an area');
select throws_ok($$ select pg_temp.post(110, title => ' Hi ') $$, '23514', null, 'or without a real title');
select throws_ok($$ select public.post_room(pg_temp.id(110), 'have', 'Sunny room', null, 9000, null,
  array(select id from public.localities where name = 'Saket'), null, null, '{woman}', current_date, '{}', '{}') $$, '23514', null, 'a flat needs its details');
select throws_ok($$ select public.post_room(pg_temp.id(110), 'need', 'Need a room', null, 9000, null,
  array(select id from public.localities where name = 'Saket'), null, null, '{woman}', current_date - 1, '{}', '{}') $$, '23514', null, 'not in the past');
select is(pg_temp.post(102, 'need'), 'saved', 'a second one');
select is(pg_temp.post(103, 'together'), 'saved', 'a third');
select is(pg_temp.post(104), 'full', 'but not a fourth');
select throws_ok($$ insert into public.room_listings (id, owner_id) values (gen_random_uuid(), pg_temp.id(1)) $$, '42501', null, 'not around the rules');
select throws_ok($$ update public.room_listings set rent = 1 $$, '42501', null, 'in any way');
select is(pg_temp.found(), '', 'nobody finds their own rooms');

-- Who sees them.
select pg_temp.sign_in(2);
select is(pg_temp.found(), 'Asha have,Asha need,Asha together', 'Bina finds all three');
select is(pg_temp.found('need'), 'Asha need', 'or one kind');
select unalike((select string_agg(to_jsonb(r)::text, '') from public.find_rooms() r), '%Secret%', 'without last names');
select results_eq($$ select distinct waiting from public.find_rooms() $$, array[0], 'or how many people asked');
select is((select count(*)::integer from public.find_rooms(p_max_rent => 12500)), 2, 'filters by rent');
select is((select count(*)::integer from public.find_rooms(p_amenities => '{ac,wifi}')), 1, 'by amenities');
select is((select count(*)::integer from public.find_rooms(p_room_type => 'shared')), 0, 'by room type');
select is((select count(*)::integer from public.find_rooms(p_nearby => true)), 3, 'by area');
select is((select count(*)::integer from public.find_rooms(p_limit => 2, p_offset => 2)), 1, 'and comes in pages');
select results_eq($$ select rent from public.find_rooms(p_sort => 'cheap') limit 3 $$, array[12000, 12000, 13000], 'cheapest first');
select throws_ok($$ select pg_temp.post(101) $$, '42501', null, 'she cannot change Asha''s room');
select is(public.set_room_open(pg_temp.id(101), false), false, 'or close it');
delete from public.room_listings where id = pg_temp.id(101);
select is(pg_temp.found('have'), 'Asha have', 'or delete it');
select is_empty($$ select 1 from public.room_listings $$, 'or read the table');
select throws_ok($$ select * from public.room_requests $$, '42501', null, 'or the requests');
select isnt_empty($$ select 1 from storage.objects where name = pg_temp.photo(1, 501) $$, 'she sees the photos');
select pg_temp.sign_in(4);
select is(pg_temp.found(), '', 'Dev does not: Asha wants to live with women');
select is_empty($$ select 1 from storage.objects where name = pg_temp.photo(1, 501) $$, 'nor the photos');
select is_empty($$ select 1 from public.room(pg_temp.id(101)) $$, 'nor with the address of the page');
select is_empty($$ select 1 from public.room_person(pg_temp.id(1)) $$, 'nor the owner');
select is(public.ask_about_room(pg_temp.id(101)), 'unavailable', 'nor can he ask');
select throws_ok($$ insert into public.saved_rooms (user_id, room_id) values (pg_temp.id(4), pg_temp.id(101)) $$, '42501', null, 'or save it');
select throws_ok($$ insert into storage.objects (bucket_id, name) values ('room-photos', pg_temp.photo(1, 777)) $$, '42501', null, 'or add photos for her');
select lives_ok($$ insert into storage.objects (bucket_id, name) values ('room-photos', pg_temp.photo(4, 778)) $$, 'only his own');

-- Saving.
select pg_temp.sign_in(2);
select lives_ok($$ insert into public.saved_rooms (user_id, room_id) values (pg_temp.id(2), pg_temp.id(101)) $$, 'Bina saves the room');
select results_eq($$ select title, is_saved from public.my_saved_rooms() $$, $$ values ('Sunny room', true) $$, 'and finds it on her list');
select pg_temp.sign_in(1);
select is_empty($$ select 1 from public.saved_rooms $$, 'Asha does not learn that');

-- Asking. Both have a flat, so they would never meet in the deck.
select pg_temp.sign_in(2);
select is(public.swipe(pg_temp.id(1), 'key'), 'unavailable', 'the deck keeps them apart');
select is(public.ask_about_room(pg_temp.id(101), ' Is it free? '), 'sent', 'but Bina can ask about the room');
select is(public.ask_about_room(pg_temp.id(101)), 'already', 'once');
select is((select my_request from public.room(pg_temp.id(101))), 'sent', 'and sees that she asked');
select is_empty($$ select 1 from public.my_matches() $$, 'that is no match yet');
select pg_temp.sign_in(3);
select is(public.ask_about_room(pg_temp.id(101)), 'sent', 'Chitra asks too');
select is(public.answer_room_request(pg_temp.id(101), pg_temp.id(3), true), 'unavailable', 'but cannot accept herself');
select is_empty($$ select 1 from public.my_room_requests() $$, 'or see who else asked');
select pg_temp.sign_in(1);
select results_eq($$ select first_name, note from public.my_room_requests() order by 1 $$, $$ values ('Bina', 'Is it free?'), ('Chitra', null) $$, 'Asha sees both');
select is((select waiting from public.my_rooms() where id = pg_temp.id(101)), 2, 'and the count');
select isnt_empty($$ select 1 from public.room_person(pg_temp.id(2)) $$, 'and who they are');
select isnt_empty($$ select 1 from storage.objects where name = pg_temp.id(2) || '/1.jpg' $$, 'with their photo');
select is(public.answer_room_request(pg_temp.id(101), pg_temp.id(3), false), 'declined', 'she says no to Chitra');
select is(public.answer_room_request(pg_temp.id(101), pg_temp.id(2), true), 'matched', 'and yes to Bina');
select results_eq($$ select first_name from public.my_matches() $$, array['Bina'], 'which is a match');
select is_empty($$ select 1 from public.my_room_requests() $$, 'nobody waits any more');
select pg_temp.sign_in(3);
select is((select my_request from public.room(pg_temp.id(101))), 'sent', 'Chitra is not told about the no');

-- Closing, old listings, reports and blocks.
select pg_temp.sign_in(1);
select is(public.set_room_open(pg_temp.id(102), false), true, 'Asha closes one');
reset role;
update public.room_listings set fresh_until = current_date - 2 where id = pg_temp.id(103);
set local role authenticated;
select is((select is_stale from public.room(pg_temp.id(103))), true, 'and forgot another');
select pg_temp.sign_in(3);
select is(pg_temp.found(), 'Asha have', 'so one is left');
select public.report_person(pg_temp.id(1), 'scam');
select is(pg_temp.found(), '', 'reporting and blocking hides it');
select pg_temp.sign_in(5);
select is((select evidence -> 'rooms' -> 0 ->> 'title' from public.list_reports() limit 1), 'Sunny room', 'the report has the room');
select public.close_report(id, 'paused') from public.list_reports();
select pg_temp.sign_in(2);
select is(pg_temp.found(), '', 'a paused person''s rooms are gone');
select pg_temp.sign_in(1);
select throws_ok($$ select pg_temp.post(101) $$, '42501', null, 'and they cannot publish');
select throws_ok($$ select public.delete_account() $$, '55000', null, 'an account waits until the photos are gone');

-- Sample people.
reset role;
delete from public.suspensions;
insert into public.room_listings (id, owner_id, kind, title, rent, city, area_ids, open_to, move_in, fresh_until)
  select pg_temp.id(601), pg_temp.id(6), 'need', 'Sample needs a room', 9000, 'Delhi NCR', array[id], '{woman}', current_date, current_date + 9
  from public.localities where name = 'Saket';
set local role authenticated;
select pg_temp.sign_in(5);
select is(pg_temp.found('need'), '', 'members never see sample rooms');
reset role;
insert into private.testers values (pg_temp.id(5));
set local role authenticated;
select is(pg_temp.found('need'), 'Sample need', 'testers do');
select is(pg_temp.post(105), 'saved', 'a tester publishes a room');
select results_eq($$ select first_name from public.my_room_requests() $$, array['Sample'], 'and a sample person asks about it');

-- Nothing for visitors.
reset role;
set local role anon;
select throws_ok($$ select * from public.find_rooms() $$, '42501', null, 'visitors see nothing');

select * from finish();
rollback;
