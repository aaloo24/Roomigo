-- Saved profiles, blocks, reports, the email check and account deletion. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(86);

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
select pg_temp.person(5, 'Admin');
insert into private.admins values (pg_temp.id(5));
insert into public.swipes (swiper_id, target_id, action, note) values
  (pg_temp.id(1), pg_temp.id(2), 'key', null), (pg_temp.id(2), pg_temp.id(1), 'super', 'Chai?');
create function pg_temp.names() returns text language sql as $$
  select coalesce(string_agg(first_name, ',' order by first_name), '') from public.discover();
$$;

-- Saved profiles.
set local role authenticated;
select pg_temp.sign_in(1);
select is(public.save_person(pg_temp.id(3)), 'saved', 'saves someone from the deck');
select is(public.save_person(pg_temp.id(3)), 'saved', 'twice is fine');
select is(public.save_person(pg_temp.id(2)), 'saved', 'saves a match');
select is(public.save_person(pg_temp.id(99)), 'unavailable', 'but not a stranger');
select results_eq($$ select first_name, my_action, is_match from public.my_saved() order by 1 $$,
  $$ values ('Bina', 'key', true), ('Chitra', null, false) $$, 'both are on the list');
select unalike((select string_agg(to_jsonb(s)::text, '') from public.my_saved() s), '%Secret%', 'without last names');
select is(pg_temp.names(), 'Admin,Chitra,Divya', 'a saved person stays in the deck');
select throws_ok($$ insert into public.favorites (owner_id, person_id) values (pg_temp.id(1), pg_temp.id(4)) $$, '42501', null, 'cannot save around the rules');
select is(public.swipe(pg_temp.id(3), 'pass'), 'saved', 'skips the saved person');
select is(public.swipe(pg_temp.id(3), 'pass'), 'already', 'only once');
select is(public.swipe(pg_temp.id(3), 'key'), 'saved', 'and can still send a key');
select is(public.swipe(pg_temp.id(4), 'pass'), 'saved', 'skips someone who is not saved');
select is(public.swipe(pg_temp.id(4), 'key'), 'already', 'which is final');
select pg_temp.sign_in(3);
select is_empty($$ select 1 from public.favorites $$, 'nobody learns that they were saved');
delete from public.favorites;
select pg_temp.sign_in(1);
select results_eq($$ select count(*)::integer from public.favorites $$, array[2], 'or removes someone else''s list');
delete from public.favorites where person_id = pg_temp.id(3);
select results_eq($$ select first_name from public.my_saved() $$, array['Bina'], 'removes a saved person');

-- Blocking.
select public.send_message(pg_temp.match(1, 2), pg_temp.id(101), 'Hi Bina');
select pg_temp.sign_in(2);
select public.send_message(pg_temp.match(1, 2), pg_temp.id(102), 'Pay me first');
select lives_ok($$ select public.block_person(pg_temp.id(1)) $$, 'Bina blocks Asha');
select results_eq($$ select first_name from public.my_blocks() $$, array['Asha'], 'and sees her on the list');
select is_empty($$ select 1 from public.my_matches() $$, 'the match is gone for Bina');
select pg_temp.sign_in(1);
select is_empty($$ select 1 from public.my_matches() $$, 'and for Asha');
select is_empty($$ select 1 from public.matches $$, 'also in the table');
select is_empty($$ select 1 from public.messages $$, 'with its messages');
select is_empty($$ select 1 from public.matched_person(pg_temp.match(1, 2)) $$, 'the profile is closed');
select is_empty($$ select 1 from public.my_saved() $$, 'the saved profile too');
select is_empty($$ select 1 from public.my_blocks() $$, 'and nothing says who did it');
select throws_ok($$ select * from public.blocks $$, '42501', null, 'not even the table');
select throws_ok($$ select public.send_message(pg_temp.match(1, 2), gen_random_uuid(), 'Why?') $$, '42501', null, 'no more messages');
select is_empty($$ select 1 from storage.objects where name like pg_temp.id(2) || '%' $$, 'no more photo');
select pg_temp.topic('online:' || pg_temp.id(2));
reset role;
insert into realtime.messages (topic, extension, private, event) values ('online:' || pg_temp.id(2), 'presence', true, 'test');
set local role authenticated;
select is_empty($$ select 1 from realtime.messages where extension = 'presence' $$, 'and not whether she is online');
select lives_ok($$ select public.unblock_person(pg_temp.id(2)) $$, 'Asha cannot lift it');
select is_empty($$ select 1 from public.my_matches() $$, 'it stays');
select pg_temp.sign_in(2);
select public.unblock_person(pg_temp.id(1));
select results_eq($$ select first_name, last_body from public.my_matches() $$, $$ values ('Asha', 'Pay me first') $$, 'Bina can, and the chat is back');
select pg_temp.sign_in(4);
select is(pg_temp.names(), 'Admin,Asha,Bina,Chitra', 'before a block, Divya meets everyone');
select public.block_person(pg_temp.id(3));
select is(pg_temp.names(), 'Admin,Asha,Bina', 'after it, not Chitra');
select pg_temp.sign_in(3);
select is(pg_temp.names(), 'Admin,Asha,Bina', 'and Chitra does not meet Divya');
select is(public.swipe(pg_temp.id(4), 'key'), 'unavailable', 'or send her a key');

-- Reports.
select pg_temp.sign_in(1);
select is(public.report_person(pg_temp.id(2), 'scam', ' Asked for a deposit ', false), 'saved', 'Asha reports Bina');
select throws_ok($$ select public.report_person(pg_temp.id(2), 'other') $$, '23514', null, '"something else" needs words');
select throws_ok($$ select public.report_person(pg_temp.id(1), 'rude') $$, '22023', null, 'nobody reports themselves');
select isnt_empty($$ select 1 from public.my_matches() $$, 'without the block, the match stays');
select throws_ok($$ select * from public.reports $$, '42501', null, 'the reporter cannot read reports');
select throws_ok($$ select * from public.list_reports() $$, '42501', null, 'in any way');
select throws_ok($$ select public.close_report(gen_random_uuid(), 'paused') $$, '42501', null, 'or decide about them');
select throws_ok($$ select public.lift_pause(pg_temp.id(2)) $$, '42501', null, 'or lift a pause');
select is(public.am_admin(), false, 'and is no admin');
select throws_ok($$ insert into public.suspensions (user_id) values (pg_temp.id(2)) $$, '42501', null, 'nobody pauses others by hand');

-- Ending a match right after being reported hides nothing from the report.
select pg_temp.sign_in(2);
select public.end_match(pg_temp.match(1, 2));
select is_empty($$ select 1 from public.my_matches() $$, 'Bina ends the match');
select pg_temp.sign_in(1);
select is_empty($$ select 1 from public.my_matches() $$, 'for both');
select is(public.swipe(pg_temp.id(2), 'key'), 'already', 'for good');
select is(public.report_person(pg_temp.id(2), 'rude'), 'saved', 'she can still be reported');
select results_eq($$ select first_name from public.my_blocks() $$, array['Bina'], 'and is blocked with it');
select pg_temp.sign_in(5);
select is(public.am_admin(), true, 'the admin');
select results_eq($$ select reported_name, reason, details, evidence ->> 'note', evidence -> 'messages' -> 1 ->> 'body', reports_about
  from public.list_reports() where reason = 'scam' $$,
  $$ values ('Bina', 'scam', 'Asked for a deposit', 'Chai?', 'Pay me first', 1) $$, 'reads the report with the messages');
select isnt_empty($$ select 1 from storage.objects where name like pg_temp.id(2) || '%' $$, 'and sees the photo');
select lives_ok($$ select public.close_report(id, 'paused') from public.list_reports() where reason = 'scam' $$, 'and pauses the account');
select is(pg_temp.names(), 'Asha,Chitra,Divya', 'nobody meets a paused person');
select pg_temp.sign_in(2);
select is(pg_temp.names(), '', 'who meets nobody either');
select isnt_empty($$ select 1 from public.suspensions $$, 'and can see why');
select pg_temp.sign_in(5);
select public.lift_pause(pg_temp.id(2));
select is(pg_temp.names(), 'Asha,Bina,Chitra,Divya', 'until the pause is lifted');

-- College or work email. Person 20 stands for the second sign-in, which owns the address.
reset role;
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.id(20), 'asha@du.ac.in', now());
create temporary table checks (n integer, answer text, check_id uuid);
grant all on checks to authenticated;
set local role authenticated;
select pg_temp.sign_in(1);
select results_eq($$ select answer from public.start_email_check('Asha@Gmail.com') $$, array['open'], 'a free address proves nothing');
select throws_ok($$ select public.start_email_check('nonsense') $$, '22023', null, 'refuses something that is not an address');
insert into checks select 1, * from public.start_email_check(' Asha@DU.ac.in ');
select is((select answer from checks where n = 1), 'send', 'a college address needs a code');
select is(public.finish_email_check((select check_id from checks where n = 1)), 'expired', 'cannot be finished without owning the address');
select is_empty($$ select 1 from public.verifications $$, 'so there is no badge');
select throws_ok($$ insert into public.verifications (user_id, email, domain, kind) values (pg_temp.id(1), 'a@b.edu', 'b.edu', 'college') $$, '42501', null, 'or by hand');
select throws_ok($$ select private.add_verification(pg_temp.id(1), 'a@b.edu') $$, '42501', null, 'or with the private helper');
select pg_temp.sign_in(20);
select is(public.finish_email_check((select check_id from checks where n = 1)), 'verified', 'the owner of the address confirms it');
select pg_temp.sign_in(1);
select results_eq($$ select kind, domain from public.verifications $$, $$ values ('college', 'du.ac.in') $$, 'and Asha has the badge');
select pg_temp.sign_in(3);
select results_eq($$ select verified_kind, verified_domain from public.discover() where first_name = 'Asha' $$, $$ values ('college', 'du.ac.in') $$, 'which others see');
select unalike((select string_agg(to_jsonb(d)::text, '') from public.discover() d), '%asha@%', 'without the address');
select is_empty($$ select 1 from public.verifications $$, 'or look up');
reset role;
select is_empty($$ select 1 from auth.users where id = pg_temp.id(20) $$, 'the empty second account is gone');
insert into auth.users (id, email, email_confirmed_at) values (pg_temp.id(21), 'asha@du.ac.in', now());
update auth.users set email = 'chitra@acme.in', email_confirmed_at = now() where id = pg_temp.id(3);
set local role authenticated;
insert into checks select 2, * from public.start_email_check('asha@du.ac.in');
select pg_temp.sign_in(21);
select is(public.finish_email_check((select check_id from checks where n = 2)), 'taken', 'one address gives one badge');
select pg_temp.sign_in(3);
select results_eq($$ select answer from public.start_email_check('chitra@acme.in') $$, array['verified'], 'the confirmed sign-in address needs no code');
insert into checks select 3, * from public.start_email_check('divya@acme.in');
reset role;
update auth.users set email = 'divya@acme.in', email_confirmed_at = now() where id = pg_temp.id(4);
set local role authenticated;
select pg_temp.sign_in(4);
select is(public.finish_email_check((select check_id from checks where n = 3)), 'taken', 'another member''s address is refused');
reset role;
select isnt_empty($$ select 1 from public.profiles where id = pg_temp.id(4) $$, 'and that member keeps their account');

-- Deleting an account.
insert into public.waitlist (email, city) values ('2@example.com', 'Delhi NCR');
set local role authenticated;
select pg_temp.sign_in(2);
select throws_ok($$ select public.delete_account() $$, '55000', null, 'waits until the photo files are gone');
reset role;
set local storage.allow_delete_query = 'true';
delete from storage.objects where name like pg_temp.id(2) || '%';
set local role authenticated;
select lives_ok($$ select public.delete_account() $$, 'Bina deletes her account');
reset role;
select is((select count(*)::integer from auth.users where id = pg_temp.id(2)) + (select count(*)::integer from public.profiles where id = pg_temp.id(2))
  + (select count(*)::integer from public.profile_private where id = pg_temp.id(2)) + (select count(*)::integer from public.matches)
  + (select count(*)::integer from public.messages) + (select count(*)::integer from public.swipes where pg_temp.id(2) in (swiper_id, target_id))
  + (select count(*)::integer from public.waitlist where email = '2@example.com'), 0, 'nothing of it is left');
select results_eq($$ select count(*)::integer from public.reports where reported_name = 'Bina' and reported_id is null $$, array[2], 'except the reports');
select isnt_empty($$ select 1 from public.profiles where id = pg_temp.id(1) $$, 'and everyone else');

-- The nightly clean-up.
update public.reports set created_at = now() - interval '366 days' where reason = 'scam';
insert into auth.users (id, email, created_at) values (pg_temp.id(30), 'typo@example.com', now() - interval '8 days'),
  (pg_temp.id(31), 'new@example.com', now());
update auth.users set created_at = now() - interval '1 year' where id = pg_temp.id(1);
insert into public.matches (user_a, user_b, ended_at) values (pg_temp.id(1), pg_temp.id(3), now() - interval '91 days'),
  (pg_temp.id(1), pg_temp.id(4), now() - interval '89 days'), (pg_temp.id(3), pg_temp.id(4), null);
select private.clean_up();
select results_eq($$ select reason from public.reports $$, array['rude'], 'removes reports after a year');
select results_eq($$ select count(*)::integer from public.matches $$, array[2], 'and ended matches after 90 days');
select results_eq($$ select id from auth.users where id in (pg_temp.id(1), pg_temp.id(30), pg_temp.id(31)) order by id $$,
  $$ values (pg_temp.id(1)), (pg_temp.id(31)) $$, 'and old addresses nobody confirmed, but never a member');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$ select public.delete_account() $$, '42501', null, 'visitors delete nothing');
select throws_ok($$ select public.report_person(pg_temp.id(1), 'rude') $$, '42501', null, 'and report nobody');

select * from finish();
rollback;
