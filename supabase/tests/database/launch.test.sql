-- Waitlist limits and consent to the terms. Run with: npm run test:db
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

create function pg_temp.visit(headers json) returns void language sql as $$
  select set_config('request.headers', headers::text, true);
$$;
create function pg_temp.join_as(who text) returns void language sql as $$
  select public.join_waitlist(who || '@example.com', 'Delhi NCR');
$$;
-- Read as the owner, because visitors can't.
create function pg_temp.total() returns integer language sql security definer as $$
  select count(*)::integer from public.waitlist where email like '%@example.com';
$$;
create function pg_temp.source(who text) returns text language sql security definer as $$
  select source from public.waitlist where email = who || '@example.com';
$$;

set local role anon;
select throws_ok($$ select private.visitor_network() $$, '42501', null, 'visitors cannot call the helper');
select throws_ok($$ select * from public.waitlist $$, '42501', null, 'visitors still cannot read the list');

select pg_temp.visit('{"cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "1.1.1.1"}');
select pg_temp.join_as('a' || n) from generate_series(1, 30) n;
select is(pg_temp.total(), 30, '30 people on one network can join');
select throws_ok($$ select pg_temp.join_as('a31') $$, 'PT429', null, 'the 31st in an hour is refused');
select pg_temp.visit('{"cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "9.9.9.9"}');
select throws_ok($$ select pg_temp.join_as('a31') $$, 'PT429', null, 'a made-up forwarding address does not help');
select pg_temp.visit('{"cf-connecting-ip": "203.0.113.8"}');
select lives_ok($$ select pg_temp.join_as('b1') $$, 'another network can still join');
select lives_ok($$ select pg_temp.join_as('b1') $$, 'the same email again gets the same answer');
select is(pg_temp.total(), 31, 'and is not added twice');
select ok(pg_temp.source('b1') !~ '203', 'the address itself is not kept');

select pg_temp.visit('{"cf-connecting-ip": "2001:db8:1:2:aaaa::1"}');
select pg_temp.join_as('v1');
select pg_temp.visit('{"cf-connecting-ip": "2001:db8:1:2:bbbb::9"}');
select pg_temp.join_as('v2');
select is(pg_temp.source('v1'), pg_temp.source('v2'), 'one IPv6 block counts as one network');
select pg_temp.visit('{"cf-connecting-ip": "nonsense"}');
select lives_ok($$ select pg_temp.join_as('c1') $$, 'an unreadable address does not break joining');

reset role;
update public.waitlist set created_at = now() - interval '61 minutes' where email like 'a%@example.com';
set local role anon;
select pg_temp.visit('{"cf-connecting-ip": "203.0.113.7"}');
select lives_ok($$ select pg_temp.join_as('a31') $$, 'an hour later the network can join again');

reset role;
insert into public.waitlist (email, city) select 'many' || n || '@example.org', 'Pune' from generate_series(1, 1000) n;
set local role anon;
select pg_temp.visit('{"cf-connecting-ip": "198.51.100.1"}');
select throws_ok($$ select pg_temp.join_as('d1') $$, 'PT429', null, '1,000 an hour is the most in all');

reset role;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-000000000001', 'asha@example.com');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000000001", "role": "authenticated"}', true);
set local role authenticated;
select lives_ok($$ insert into public.consents (user_id, document, version)
  values ('00000000-0000-0000-0000-000000000001', 'terms', '1') $$, 'agreement to the terms is saved');
select throws_ok($$ insert into public.consents (user_id, document, version)
  values ('00000000-0000-0000-0000-000000000001', 'other', '1') $$, '23514', null, 'other documents are refused');

select * from finish();
rollback;
