-- Matches, messages, who can read them, and "I found my roommate". Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(62);

create function pg_temp.id(n integer) returns uuid language sql immutable as $$
  select ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid;
$$;
create function pg_temp.sign_in(n integer) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', pg_temp.id(n), 'role', 'authenticated')::text, true);
$$;
create function pg_temp.person(n integer, name text, demo boolean default false) returns void language sql as $$
  insert into auth.users (id, email) values (pg_temp.id(n), n || '@example.com');
  insert into public.profiles (id, first_name, gender, occupation, college, completed_at, is_demo, photo_path)
    values (pg_temp.id(n), name, 'woman', 'student', 'College', now(), demo, pg_temp.id(n) || '/1.jpg');
  insert into public.profile_private (id, last_name, date_of_birth) values (pg_temp.id(n), 'Secret', '2004-03-09');
  insert into public.lifestyle (id, sleep, food, smoking, drinking, cleanliness, guests, languages)
    values (pg_temp.id(n), 'early', 'veg', 'no', 'no', 'tidy', 'rarely', '{Hindi}');
  insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to)
    select pg_temp.id(n), 'need', 'Delhi NCR', array[id], 10000, 15000, current_date + 30, '{woman}'
    from public.localities where name = 'Saket';
  insert into storage.objects (bucket_id, name) values ('profile-photos', pg_temp.id(n) || '/1.jpg');
$$;
-- The match of two people, looked up as the owner of the database.
create function pg_temp.match(a integer, b integer) returns uuid language sql security definer as $$
  select id from public.matches where user_a = pg_temp.id(least(a, b)) and user_b = pg_temp.id(greatest(a, b));
$$;
create function pg_temp.topic(name text) returns void language sql as $$
  select set_config('realtime.topic', name, true);
$$;

select pg_temp.person(1, 'Asha');
select pg_temp.person(2, 'Bina');
select pg_temp.person(3, 'Chitra');
select pg_temp.person(4, 'Divya');
select pg_temp.person(5, 'Sample', demo => true);
insert into private.testers values (pg_temp.id(1));

-- Matching.
set local role authenticated;
select pg_temp.sign_in(1);
select is(public.swipe(pg_temp.id(2), 'key'), 'saved', 'one key is not a match');
select is_empty($$ select 1 from public.my_matches() $$, 'and shows no match');
select pg_temp.sign_in(2);
select is(public.swipe(pg_temp.id(1), 'super', 'Hello'), 'matched', 'a super key answers a key');
select results_eq($$ select first_name, score, is_new, unread, last_body from public.my_matches() $$,
  $$ values ('Asha', 100, true, 0, null::text) $$, 'the match shows up for the second person');
select pg_temp.sign_in(1);
select results_eq($$ select first_name, is_new from public.my_matches() $$, $$ values ('Bina', true) $$, 'and for the first');
select is(public.swipe(pg_temp.id(3), 'key'), 'saved', 'a key to someone else');
select pg_temp.sign_in(3);
select is(public.swipe(pg_temp.id(1), 'pass'), 'saved', 'who skips');
select is_empty($$ select 1 from public.my_matches() $$, 'a key and a skip are not a match');

-- Nobody can make a match or a message by hand.
select throws_ok($$ insert into public.matches (user_a, user_b) values (pg_temp.id(1), pg_temp.id(3)) $$, '42501', null, 'cannot create a match');
select throws_ok($$ insert into public.messages (id, match_id, sender_id, body) values (gen_random_uuid(), pg_temp.match(1, 2), pg_temp.id(3), 'Hi') $$, '42501', null, 'cannot write a message directly');
select throws_ok($$ select * from public.conversations $$, '42501', null, 'cannot see how far others have read');
select throws_ok($$ select private.other_in(pg_temp.match(1, 2)) $$, '42501', null, 'cannot use the private helpers');
select throws_ok($$ select * from private.compare(pg_temp.id(1), array[pg_temp.id(2)]) $$, '42501', null, 'cannot compare other people');

-- Messages.
select pg_temp.sign_in(1);
select is((public.send_message(pg_temp.match(1, 2), pg_temp.id(101), E'  Hi Bina \n')).body, 'Hi Bina', 'sends a message without the spaces around it');
select is((public.send_message(pg_temp.match(1, 2), pg_temp.id(101), 'Hi Bina')).id, pg_temp.id(101), 'sending it again is fine');
select results_eq($$ select count(*)::integer from public.messages $$, array[1], 'and adds nothing');
select throws_ok($$ select public.send_message(pg_temp.match(1, 2), gen_random_uuid(), E' \n ') $$, '23514', null, 'refuses an empty message');
select throws_ok($$ select public.send_message(pg_temp.match(1, 2), gen_random_uuid(), repeat('a', 1001)) $$, '23514', null, 'refuses a very long message');
select throws_ok($$ select public.send_message(pg_temp.match(1, 3), gen_random_uuid(), 'Hi') $$, '42501', null, 'cannot write to someone who is not a match');
select results_eq($$ select unread, last_body, last_is_mine from public.my_matches() $$, $$ values (0, 'Hi Bina', true) $$, 'own messages are not unread');
select throws_ok($$ update public.messages set body = 'Changed' $$, '42501', null, 'cannot change a message');
select throws_ok($$ delete from public.messages $$, '42501', null, 'cannot delete a message');

select pg_temp.sign_in(2);
select results_eq($$ select body from public.messages $$, array['Hi Bina'], 'the other person reads it');
select results_eq($$ select unread, is_new, last_is_mine from public.my_matches() $$, $$ values (1, true, false) $$, 'and has one unread');
select throws_ok($$ select public.send_message(pg_temp.match(1, 2), pg_temp.id(101), 'Mine now') $$, '23505', null, 'cannot take over the id of someone else''s message');
select lives_ok($$ select public.read_chat(pg_temp.match(1, 2)) $$, 'opens the chat');
select results_eq($$ select unread, is_new from public.my_matches() $$, $$ values (0, false) $$, 'which marks it as read');
select pg_temp.sign_in(1);
select results_eq($$ select is_new from public.my_matches() $$, array[true], 'only for the person who read it');

-- Someone who is not in the chat.
select pg_temp.sign_in(3);
select is_empty($$ select 1 from public.messages $$, 'an outsider reads no messages');
select is_empty($$ select 1 from public.matches $$, 'and sees no matches');
select throws_ok($$ select public.send_message(pg_temp.match(1, 2), gen_random_uuid(), 'Hi') $$, '42501', null, 'and cannot write');
select lives_ok($$ select public.read_chat(pg_temp.match(1, 2)) $$, 'marking a strange chat as read does nothing');
select is_empty($$ select 1 from public.matched_person(pg_temp.match(1, 2)) $$, 'and opens no profile');
select throws_ok($$ select public.found_roommate(pg_temp.match(1, 2)) $$, '42501', null, 'cannot say they found someone in a strange match');
select throws_ok($$ select public.sample_reply(pg_temp.match(1, 2)) $$, '42501', null, 'cannot make people in it answer');
select pg_temp.sign_in(2);
select results_eq($$ select unread from public.my_matches() $$, array[0], 'the outsider changed nothing');

-- Live channels.
select pg_temp.sign_in(1);
reset role;
insert into realtime.messages (topic, extension, private, event) values
  ('user:' || pg_temp.id(1), 'broadcast', true, 'test'), ('online:' || pg_temp.id(1), 'presence', true, 'test');
set local role authenticated;
select pg_temp.topic('user:' || pg_temp.id(1));
select isnt_empty($$ select 1 from realtime.messages where extension = 'broadcast' $$, 'hears own news');
select pg_temp.sign_in(2);
select is_empty($$ select 1 from realtime.messages $$, 'not someone else''s news');
select pg_temp.topic('online:' || pg_temp.id(1));
select isnt_empty($$ select 1 from realtime.messages where extension = 'presence' $$, 'a match sees who is online');
select throws_ok($$ insert into realtime.messages (topic, extension) values ('online:' || pg_temp.id(1), 'presence') $$, '42501', null, 'but cannot pretend to be them');
select pg_temp.sign_in(3);
select is_empty($$ select 1 from realtime.messages $$, 'a stranger does not see who is online');
select pg_temp.sign_in(1);
select lives_ok($$ insert into realtime.messages (topic, extension) values ('online:' || pg_temp.id(1), 'presence') $$, 'can appear online');
select pg_temp.topic('user:' || pg_temp.id(1));
select throws_ok($$ insert into realtime.messages (topic, extension) values ('user:' || pg_temp.id(1), 'broadcast') $$, '42501', null, 'cannot send news');

-- A match stays open when plans change, and so do the photo and the profile.
reset role;
update public.preferences set open_to = '{man}' where id = pg_temp.id(2);
set local role authenticated;
select results_eq($$ select first_name from public.matched_person(pg_temp.match(1, 2)) $$, array['Bina'], 'the profile of a match stays open');
select unalike((select string_agg(to_jsonb(p)::text, '') from public.matched_person(pg_temp.match(1, 2)) p), '%Secret%', 'without the last name');
select isnt_empty($$ select 1 from storage.objects where name like pg_temp.id(2) || '%' $$, 'and the photo');

-- "I found my roommate".
select isnt_empty($$ select 1 from public.discover() where first_name = 'Divya' $$, 'Divya is in the deck');
select lives_ok($$ select public.found_roommate(pg_temp.match(1, 2)) $$, 'Asha found her roommate');
select results_eq($$ select match_id, through_app from public.found_roommates $$, $$ values (pg_temp.match(1, 2), true) $$, 'which is saved');
select is_empty($$ select 1 from public.discover() $$, 'and closes her deck');
select is(public.swipe(pg_temp.id(4), 'key'), 'unavailable', 'and her swipes');
select pg_temp.sign_in(4);
select is_empty($$ select 1 from public.discover() where first_name = 'Asha' $$, 'nobody meets her any more');
select is_empty($$ select 1 from public.found_roommates $$, 'or can look it up');
select pg_temp.sign_in(2);
select results_eq($$ select has_found from public.my_matches() $$, array[true], 'her matches are told');
select pg_temp.sign_in(1);
select lives_ok($$ select public.look_again() $$, 'she looks again');
select isnt_empty($$ select 1 from public.discover() $$, 'and the deck is back');

-- Sample people.
reset role;
insert into public.swipes (swiper_id, target_id, action) values (pg_temp.id(5), pg_temp.id(1), 'key');
set local role authenticated;
select is(public.swipe(pg_temp.id(5), 'key'), 'matched', 'a sample person can match');
select public.sample_reply(pg_temp.match(1, 5));
select public.send_message(pg_temp.match(1, 5), gen_random_uuid(), 'Hi');
select public.sample_reply(pg_temp.match(1, 5));
select public.sample_reply(pg_temp.match(1, 5));
select results_eq($$ select unread from public.my_matches() where is_demo $$, array[1], 'and answers each message once');
select public.restart_samples();
select results_eq($$ select first_name from public.my_matches() $$, array['Bina'], 'starting over ends only sample matches');

-- A flood of messages.
select throws_ok($$ select public.send_message(pg_temp.match(1, 2), gen_random_uuid(), 'Spam ' || n) from generate_series(1, 31) n $$, 'PT429', null, 'too many messages in a minute are refused');

reset role;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select * from public.my_matches() $$, '42501', null, 'visitors have no matches');
select throws_ok($$ select * from public.messages $$, '42501', null, 'visitors read no messages');

select * from finish();
rollback;
