-- Launch check (build step 6): slows down made-up waitlist signups, and records agreement to the terms of use.

-- Where a signup came from, scrambled so that it can't be turned back into a network address. Forgotten after a day.
alter table public.waitlist add column source text;
create index waitlist_created_at_idx on public.waitlist (created_at);

create table private.waitlist_salt (salt text not null default gen_random_uuid()::text || gen_random_uuid()::text);
insert into private.waitlist_salt default values;
alter table private.waitlist_salt enable row level security;
revoke all on private.waitlist_salt from public, anon, authenticated;

-- The visitor's network. Cloudflare, in front of Supabase, sets cf-connecting-ip itself, so a visitor can't make it up.
-- One home or phone gets a whole /64 block of IPv6 addresses, so the block counts as one.
create function private.visitor_network() returns text
language plpgsql stable set search_path = '' as $$
declare
  headers json := nullif(current_setting('request.headers', true), '')::json;
  address inet;
begin
  address := coalesce(headers ->> 'cf-connecting-ip', btrim(split_part(headers ->> 'x-forwarded-for', ',', 1)));
  return host(network(set_masklen(address, case family(address) when 6 then 64 else 32 end)));
exception when invalid_text_representation then
  return null;
end $$;
revoke all on function private.visitor_network() from public, anon, authenticated;

-- As before, and now at most 30 new emails an hour from one network and 1,000 an hour in all. Many phones in India share
-- one address, and so does a college, so the first number is not lower. Over the limit it answers "429 Too Many Requests".
create or replace function public.join_waitlist(p_email text, p_city text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  from_network text;
  hour_ago timestamptz := now() - interval '1 hour';
begin
  select encode(sha256(convert_to(salt || private.visitor_network(), 'utf8')), 'hex') into from_network
  from private.waitlist_salt;
  -- One signup at a time, so many at the same instant can't all be counted as the first.
  perform pg_advisory_xact_lock(hashtextextended('waitlist', 0));
  if (select count(*) from public.waitlist where created_at > hour_ago) >= 1000
     or (select count(*) from public.waitlist where created_at > hour_ago and source = from_network) >= 30 then
    raise exception 'Too many signups' using errcode = 'PT429';
  end if;
  insert into public.waitlist (email, city, source)
  values (lower(btrim(p_email)), btrim(p_city), from_network)
  on conflict (email) do nothing;
end $$;

select cron.schedule('forget-waitlist-source', '45 21 * * *', -- 3:15 in India
  $$update public.waitlist set source = null where source is not null and created_at < now() - interval '1 day'$$);

-- With 10,000 members in one city the deck took 0.75 seconds, and most of that was Postgres setting search_path for every
-- pair. Without the setting it can build these three into the query: 0.27 seconds. They only do sums on their arguments,
-- so there is no name in them that a changed search_path could redirect.
alter function private.closeness(text, text, text[]) reset search_path;
alter function private.food_fit(text, text) reset search_path;
alter function private.budget_fit(integer, integer, integer, integer) reset search_path;

alter table public.consents drop constraint consents_document_check;
alter table public.consents add constraint consents_document_check check (document in ('privacy', 'terms'));

-- To undo:
--   select cron.unschedule('forget-waitlist-source');
--   run "create function public.join_waitlist" from the waitlist migration again, as "create or replace"
--     (drop the function first: its language changed), with its revoke and grant
--   drop function private.visitor_network(); drop table private.waitlist_salt;
--   alter table public.waitlist drop column source; drop index public.waitlist_created_at_idx;
--   alter function private.closeness(text, text, text[]) set search_path = ''; and the same for the other two
--   delete the 'terms' rows in public.consents, then put the old check back
