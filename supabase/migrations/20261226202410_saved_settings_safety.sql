-- Saved profiles, block, report, ending a match, the college or work email check, and account deletion (build step 5).
-- Blocking and ending a match hide the chat from both people at once. The rows stay for a while, so nobody can make
-- the proof disappear by ending the match before they are reported.

-- People someone wants to come back to. Nobody is told that they were saved.
create table public.favorites (
  owner_id uuid not null references public.profiles (id) on delete cascade,
  person_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, person_id),
  constraint not_yourself check (owner_id <> person_id)
);
create index favorites_person_id_idx on public.favorites (person_id);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint not_yourself check (blocker_id <> blocked_id)
);
create index blocks_blocked_id_idx on public.blocks (blocked_id);

-- Kept when either account is deleted, so that a deleted account doesn't take the proof with it. Closed to the browser.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  reported_id uuid references public.profiles (id) on delete set null,
  reported_name text not null,
  reason text not null check (reason in ('fake', 'scam', 'rude', 'unsafe', 'underage', 'other')),
  details text check (details = btrim(details) and char_length(details) between 1 and 1000),
  -- What the reporter could see at that moment: words about themselves, a super key note and the last messages.
  evidence jsonb not null,
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  outcome text check (outcome in ('no_action', 'paused')),
  constraint closed_with_outcome check ((closed_at is null) = (outcome is null)),
  constraint other_needs_details check (reason <> 'other' or details is not null)
);
create index reports_reporter_id_idx on public.reports (reporter_id, created_at);
create index reports_reported_id_idx on public.reports (reported_id);

-- Accounts paused by a person who read a report. A report alone never pauses anyone.
create table public.suspensions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Who may read reports. Add someone in the SQL editor:
--   insert into private.admins (user_id) select id from auth.users where email = 'name@example.com';
create table private.admins (user_id uuid primary key references auth.users (id) on delete cascade);

-- A confirmed college or work address. Others see the kind and the part after the @, never the address.
create table public.verifications (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  email text not null unique,
  domain text not null,
  kind text not null check (kind in ('college', 'work')),
  verified_at timestamptz not null default now()
);
-- Checks that are waiting for the code from the email.
create table private.email_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);
create index email_checks_user_id_idx on private.email_checks (user_id, created_at);

-- Anyone can get an address here, so it says nothing about a college or a job.
create table private.open_mail_domains (domain text primary key);
insert into private.open_mail_domains (domain)
select unnest(array[
  'gmail.com', 'googlemail.com', 'outlook.com', 'outlook.in', 'hotmail.com', 'hotmail.co.uk', 'live.com', 'live.in',
  'msn.com', 'yahoo.com', 'yahoo.in', 'yahoo.co.in', 'yahoo.co.uk', 'ymail.com', 'rocketmail.com', 'rediffmail.com',
  'rediff.com', 'icloud.com', 'me.com', 'mac.com', 'aol.com', 'aim.com', 'proton.me', 'protonmail.com', 'pm.me',
  'zoho.com', 'zohomail.com', 'zohomail.in', 'gmx.com', 'gmx.net', 'mail.com', 'email.com', 'yandex.com', 'yandex.ru',
  'mail.ru', 'fastmail.com', 'tutanota.com', 'tuta.io', 'tuta.com', 'hey.com', 'duck.com', 'qq.com', '163.com',
  'mozmail.com', 'privaterelay.appleid.com', 'users.noreply.github.com',
  'mailinator.com', 'guerrillamail.com', 'sharklasers.com', '10minutemail.com', 'temp-mail.org', 'tempmail.com',
  'yopmail.com', 'trashmail.com', 'getnada.com', 'maildrop.cc', 'dispostable.com', 'throwawaymail.com',
  'fakeinbox.com', 'mohmal.com', 'emailondeck.com', 'mintemail.com', 'moakt.com', 'mail.tm', 'tempail.com'
]);

alter table public.matches add column ended_at timestamptz;

alter table public.favorites enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.suspensions enable row level security;
alter table public.verifications enable row level security;
alter table private.admins enable row level security;
alter table private.email_checks enable row level security;
alter table private.open_mail_domains enable row level security;

create policy "read own" on public.favorites for select to authenticated using (owner_id = (select auth.uid()));
create policy "remove own" on public.favorites for delete to authenticated using (owner_id = (select auth.uid()));
create policy "read own" on public.suspensions for select to authenticated using (user_id = (select auth.uid()));
create policy "read own" on public.verifications for select to authenticated using (user_id = (select auth.uid()));
create policy "remove own" on public.verifications for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.favorites, public.blocks, public.reports, public.suspensions, public.verifications
  from public, anon, authenticated;
grant select, delete on public.favorites, public.verifications to authenticated;
grant select on public.suspensions to authenticated;

-- Matches that both people can still open: not ended, nobody blocked the other, and nobody is paused.
create function private.is_open(p_match public.matches) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_match.ended_at is null
    and not exists (select 1 from public.blocks b
      where (b.blocker_id, b.blocked_id) in ((p_match.user_a, p_match.user_b), (p_match.user_b, p_match.user_a)))
    and not exists (select 1 from public.suspensions s where s.user_id in (p_match.user_a, p_match.user_b))
$$;
create view private.open_matches as select m.* from public.matches m where private.is_open(m);

-- The rule on messages looks at this one, so messages of a closed match are closed too.
alter policy "read own" on public.matches
  using ((select auth.uid()) in (user_a, user_b) and private.is_open(matches));

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.admins where user_id = (select auth.uid()))
$$;

-- As before, and now without people who blocked each other and accounts that are paused.
create or replace function private.can_meet(p_me uuid, p_other uuid default null) returns setof uuid
language sql stable security definer set search_path = '' as $$
  with today as (select (now() at time zone 'Asia/Kolkata')::date as day),
       rules as (select max_days_apart from private.scoring order by version desc limit 1)
  select them.id
  from public.preferences my_search
  join public.profiles me on me.id = my_search.id
  join public.preferences search on search.city = my_search.city and search.id <> my_search.id
  join public.profiles them on them.id = search.id
  cross join today
  cross join rules
  where my_search.id = p_me
    and (p_other is null or search.id = p_other)
    and me.completed_at is not null
    and them.completed_at is not null
    and them.gender = any (my_search.open_to)
    and me.gender = any (search.open_to)
    and not (my_search.flat_status = 'have' and search.flat_status = 'have')
    -- A move-in date that has passed means "as soon as possible".
    and abs(greatest(my_search.move_in, today.day) - greatest(search.move_in, today.day)) <= rules.max_days_apart
    and not exists (select 1 from public.found_roommates f where f.user_id in (p_me, them.id))
    and not exists (select 1 from public.suspensions s where s.user_id in (p_me, them.id))
    and not exists (select 1 from public.blocks b
      where (b.blocker_id, b.blocked_id) in ((p_me, them.id), (them.id, p_me)))
    and (not them.is_demo or exists (select 1 from private.testers t where t.user_id = p_me))
$$;

-- As before, and now with the college or work badge.
drop function private.compare(uuid, uuid[]);
create function private.compare(p_me uuid, p_people uuid[]) returns table (
  id uuid,
  first_name text,
  age integer,
  gender text,
  occupation text,
  college text,
  company text,
  job_title text,
  bio text,
  photo_path text,
  is_demo boolean,
  flat_status text,
  area_ids smallint[],
  budget_min integer,
  budget_max integer,
  move_in date,
  sleep text,
  food text,
  smoking text,
  drinking text,
  cleanliness text,
  guests text,
  languages text[],
  score integer,
  lifestyle_score integer,
  budget_score integer,
  location_score integer,
  food_score integer,
  occupation_score integer,
  verified_kind text,
  verified_domain text
)
language sql stable security definer set search_path = '' as $$
  with scoring as (select * from private.scoring order by version desc limit 1),
  people as (
    select
      p, l, s,
      extract(year from age((now() at time zone 'Asia/Kolkata')::date, d.date_of_birth))::integer as years,
      (private.closeness(l.sleep, my_life.sleep, '{early,flexible,late}')
        + private.closeness(l.cleanliness, my_life.cleanliness, '{spotless,tidy,relaxed}')
        + private.closeness(l.guests, my_life.guests, '{rarely,sometimes,often}')
        + private.closeness(l.smoking, my_life.smoking, '{no,outside,yes}')
        + private.closeness(l.drinking, my_life.drinking, '{no,sometimes,yes}')) / 5 as lifestyle_fit,
      private.budget_fit(s.budget_min, s.budget_max, my_search.budget_min, my_search.budget_max) as budget_fit,
      case
        when s.area_ids && my_search.area_ids then 1
        when exists (
          select 1 from public.localities a join public.localities b on b.city = a.city and b.zone = a.zone
          where a.id = any (s.area_ids) and b.id = any (my_search.area_ids)) then 0.7
        else 0.3
      end as location_fit,
      private.food_fit(l.food, my_life.food) as food_fit,
      case when p.occupation = me.occupation then 1 else 0.5 end as occupation_fit
    from public.profiles me
    join public.lifestyle my_life on my_life.id = me.id
    join public.preferences my_search on my_search.id = me.id
    join public.profiles p on p.id = any (p_people)
    join public.profile_private d on d.id = p.id
    join public.lifestyle l on l.id = p.id
    join public.preferences s on s.id = p.id
    where me.id = p_me
  )
  select
    (p).id, (p).first_name, years, (p).gender, (p).occupation, (p).college, (p).company, (p).job_title, (p).bio,
    (p).photo_path, (p).is_demo,
    (s).flat_status, (s).area_ids, (s).budget_min, (s).budget_max, (s).move_in,
    (l).sleep, (l).food, (l).smoking, (l).drinking, (l).cleanliness, (l).guests, (l).languages,
    round(lifestyle_fit * scoring.lifestyle + budget_fit * scoring.budget + location_fit * scoring.location
      + food_fit * scoring.food + occupation_fit * scoring.occupation)::integer,
    round(lifestyle_fit * 100)::integer, round(budget_fit * 100)::integer, round(location_fit * 100)::integer,
    round(food_fit * 100)::integer, round(occupation_fit * 100)::integer,
    v.kind, v.domain
  from people
  cross join scoring
  left join public.verifications v on v.user_id = (p).id
$$;

drop function public.discover(integer);
create function public.discover(p_limit integer default 20) returns table (
  id uuid,
  first_name text,
  age integer,
  gender text,
  occupation text,
  college text,
  company text,
  job_title text,
  bio text,
  photo_path text,
  is_demo boolean,
  flat_status text,
  area_ids smallint[],
  budget_min integer,
  budget_max integer,
  move_in date,
  sleep text,
  food text,
  smoking text,
  drinking text,
  cleanliness text,
  guests text,
  languages text[],
  score integer,
  lifestyle_score integer,
  budget_score integer,
  location_score integer,
  food_score integer,
  occupation_score integer,
  verified_kind text,
  verified_domain text,
  sent_super boolean,
  super_note text
)
language sql stable security definer set search_path = '' as $$
  with me as (select (select auth.uid()) as id),
  rules as (select skipped_return_days from private.scoring order by version desc limit 1),
  -- Nobody comes twice, except someone skipped a while ago who has changed their profile since.
  undecided as (
    select meet.id
    from me
    cross join rules
    cross join lateral private.can_meet(me.id) as meet (id)
    left join public.swipes mine on mine.swiper_id = me.id and mine.target_id = meet.id
    where mine.target_id is null or (
      mine.action = 'pass'
      and mine.created_at < now() - make_interval(days => rules.skipped_return_days)
      and mine.created_at < (
        select greatest(p.updated_at, l.updated_at, s.updated_at)
        from public.profiles p join public.lifestyle l on l.id = p.id join public.preferences s on s.id = p.id
        where p.id = meet.id))
  )
  select them.*, got.target_id is not null, got.note
  from me
  cross join lateral private.compare(me.id, array(select u.id from undecided u)) them
  left join public.filters f on f.id = me.id
  left join public.swipes got on got.swiper_id = them.id and got.target_id = me.id and got.action = 'super'
  where (f.occupation is null or them.occupation = f.occupation)
    and (f.flat is null or (them.flat_status = 'have') = (f.flat = 'have'))
    and (f.no_smoking is not true or them.smoking = 'no')
    and (f.no_drinking is not true or them.drinking = 'no')
    and (f.veg_only is not true or them.food in ('veg', 'jain', 'vegan'))
    and (f.nearby_only is not true or them.location_score >= 70)
    and (f.id is null or them.age between f.age_min and f.age_max)
  order by got.target_id is not null desc, them.score desc, them.id
  limit least(greatest(p_limit, 1), 50)
$$;

drop function public.my_matches();
create function public.my_matches() returns table (
  match_id uuid,
  matched_at timestamptz,
  id uuid,
  first_name text,
  age integer,
  occupation text,
  college text,
  company text,
  job_title text,
  photo_path text,
  is_demo boolean,
  score integer,
  verified_kind text,
  has_found boolean,
  is_new boolean,
  unread integer,
  last_body text,
  last_at timestamptz,
  last_is_mine boolean
)
language sql stable security definer set search_path = '' as $$
  with mine as (
    select m.id, m.created_at,
      case when m.user_a = auth.uid() then m.user_b else m.user_a end as other,
      case when m.user_a = auth.uid() then c.read_a else c.read_b end as read
    from private.open_matches m join public.conversations c on c.match_id = m.id
    where auth.uid() in (m.user_a, m.user_b)
  )
  select mine.id, mine.created_at,
    them.id, them.first_name, them.age, them.occupation, them.college, them.company, them.job_title, them.photo_path,
    them.is_demo, them.score, them.verified_kind,
    exists (select 1 from public.found_roommates f where f.user_id = them.id),
    mine.read is null,
    (select count(*)::integer from public.messages u
      where u.match_id = mine.id and u.seq > coalesce(mine.read, 0) and u.sender_id = them.id),
    last.body, last.created_at, last.sender_id = auth.uid()
  from mine
  join private.compare(auth.uid(), array(select other from mine)) them on them.id = mine.other
  left join lateral (
    select body, created_at, sender_id from public.messages where match_id = mine.id order by seq desc limit 1
  ) last on true
  order by coalesce(last.created_at, mine.created_at) desc, mine.id
$$;

drop function public.matched_person(uuid);
create function public.matched_person(p_match uuid) returns table (
  id uuid,
  first_name text,
  age integer,
  gender text,
  occupation text,
  college text,
  company text,
  job_title text,
  bio text,
  photo_path text,
  is_demo boolean,
  flat_status text,
  area_ids smallint[],
  budget_min integer,
  budget_max integer,
  move_in date,
  sleep text,
  food text,
  smoking text,
  drinking text,
  cleanliness text,
  guests text,
  languages text[],
  score integer,
  lifestyle_score integer,
  budget_score integer,
  location_score integer,
  food_score integer,
  occupation_score integer,
  verified_kind text,
  verified_domain text
)
language sql stable security definer set search_path = '' as $$
  select * from private.compare(auth.uid(), array[private.other_in(p_match)])
$$;

-- As before, and now someone who was skipped can still get a key from the Saved screen.
create or replace function public.swipe(p_target uuid, p_action text, p_note text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  rules private.scoring;
  today timestamptz := date_trunc('day', now(), 'Asia/Kolkata');
  earlier public.swipes;
begin
  if p_action is null or p_action not in ('pass', 'key', 'super') then
    raise exception 'Unknown action' using errcode = '22023';
  end if;
  -- One at a time for each person, so two quick taps can't both use the last super key.
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  select * into rules from private.scoring order by version desc limit 1;

  if not exists (select 1 from private.can_meet(me, p_target)) then
    return 'unavailable';
  end if;

  select * into earlier from public.swipes where swiper_id = me and target_id = p_target;
  if found and (earlier.action <> 'pass'
      or (earlier.created_at >= now() - make_interval(days => rules.skipped_return_days)
        and (p_action = 'pass'
          or not exists (select 1 from public.favorites where owner_id = me and person_id = p_target)))) then
    return 'already';
  end if;

  if (select count(*) from public.swipes where swiper_id = me and created_at >= today) >= rules.swipes_a_day then
    return 'limit';
  end if;
  if p_action = 'super' and (select count(*) from public.swipes
      where swiper_id = me and action = 'super' and created_at >= today) >= rules.super_a_day then
    return 'super_used';
  end if;

  insert into public.swipes (swiper_id, target_id, action, note)
  values (me, p_target, p_action, case when p_action = 'super' then nullif(btrim(p_note), '') end)
  on conflict (swiper_id, target_id) do update
    set action = excluded.action, note = excluded.note, created_at = now();
  -- The match_keys trigger has just made the match if there is one.
  if exists (select 1 from public.matches where user_a = least(me, p_target) and user_b = greatest(me, p_target)) then
    return 'matched';
  end if;
  return 'saved';
end $$;

-- As before, and now only for matches that are still open.
create or replace function private.other_in(p_match uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select case when user_a = auth.uid() then user_b else user_a end
  from private.open_matches where id = p_match and auth.uid() in (user_a, user_b)
$$;

create or replace function private.can_see_online(p_topic text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_topic = 'online:' || auth.uid() or exists (
    select 1 from private.open_matches where auth.uid() in (user_a, user_b)
      and p_topic = 'online:' || case when user_a = auth.uid() then user_b else user_a end)
$$;

-- As before, and now also for someone who reads a report about that person.
create or replace function private.can_see_photo(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.photo_path = p_name and (
      exists (select 1 from private.can_meet((select auth.uid()), p.id))
      or exists (select 1 from private.open_matches m
        where m.user_a = least(p.id, (select auth.uid())) and m.user_b = greatest(p.id, (select auth.uid())))
      or (private.is_admin() and exists (select 1 from public.reports r where r.reported_id = p.id))))
$$;

-- As before, and now also unblocks sample people.
create or replace function public.restart_samples() returns void
language sql security definer set search_path = '' as $$
  delete from public.blocks b using public.profiles p
  where b.blocker_id = (select auth.uid()) and p.id = b.blocked_id and p.is_demo;
  delete from public.matches m using public.profiles p
  where auth.uid() in (m.user_a, m.user_b) and p.id in (m.user_a, m.user_b) and p.is_demo;
  delete from public.swipes s using public.profiles p
  where s.swiper_id = (select auth.uid()) and p.id = s.target_id and p.is_demo
$$;

-- Tells both devices when a chat opens or closes, so it appears or disappears by itself.
create function private.announce_match() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.tell(old);
  return null;
end $$;
create trigger announce_end after update of ended_at or delete on public.matches
  for each row execute function private.announce_match();

create function private.announce_block() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  pair public.blocks := coalesce(new, old);
begin
  perform private.tell(m) from public.matches m
  where m.user_a = least(pair.blocker_id, pair.blocked_id) and m.user_b = greatest(pair.blocker_id, pair.blocked_id);
  return null;
end $$;
create trigger announce_block after insert or delete on public.blocks
  for each row execute function private.announce_block();

create function private.announce_suspension() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  person uuid := coalesce(new.user_id, old.user_id);
begin
  perform private.tell(m) from public.matches m where person in (m.user_a, m.user_b);
  return null;
end $$;
create trigger announce_suspension after insert or delete on public.suspensions
  for each row execute function private.announce_suspension();

-- Saved profiles. Answers: 'saved', 'unavailable' (not someone they may see) or 'full'.
create function public.save_person(p_target uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if not exists (select 1 from private.can_meet(me, p_target)) and not exists (
      select 1 from private.open_matches where user_a = least(me, p_target) and user_b = greatest(me, p_target)) then
    return 'unavailable';
  end if;
  if (select count(*) from public.favorites where owner_id = me) >= 200 then
    return 'full';
  end if;
  insert into public.favorites (owner_id, person_id) values (me, p_target) on conflict do nothing;
  return 'saved';
end $$;

-- Everyone the signed-in person saved and may still see, newest first.
create function public.my_saved() returns table (
  id uuid,
  first_name text,
  age integer,
  gender text,
  occupation text,
  college text,
  company text,
  job_title text,
  bio text,
  photo_path text,
  is_demo boolean,
  flat_status text,
  area_ids smallint[],
  budget_min integer,
  budget_max integer,
  move_in date,
  sleep text,
  food text,
  smoking text,
  drinking text,
  cleanliness text,
  guests text,
  languages text[],
  score integer,
  lifestyle_score integer,
  budget_score integer,
  location_score integer,
  food_score integer,
  occupation_score integer,
  verified_kind text,
  verified_domain text,
  my_action text,
  is_match boolean
)
language sql stable security definer set search_path = '' as $$
  with saved as (
    select f.person_id, f.created_at,
      exists (select 1 from private.open_matches m
        where m.user_a = least(f.owner_id, f.person_id) and m.user_b = greatest(f.owner_id, f.person_id)) as is_match
    from public.favorites f where f.owner_id = (select auth.uid())
  ),
  visible as (
    select * from saved
    where is_match or person_id in (select * from private.can_meet((select auth.uid())))
  )
  select them.*, mine.action, visible.is_match
  from visible
  join private.compare((select auth.uid()), array(select person_id from visible)) them on them.id = visible.person_id
  left join public.swipes mine on mine.swiper_id = (select auth.uid()) and mine.target_id = them.id
  order by visible.created_at desc, them.id
$$;

-- Hides two people from each other everywhere. The blocked person is not told.
create function public.block_person(p_target uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.blocks (blocker_id, blocked_id)
  select (select auth.uid()), id from public.profiles where id = p_target
  on conflict do nothing;
  delete from public.favorites where owner_id = (select auth.uid()) and person_id = p_target;
$$;

create function public.unblock_person(p_target uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.blocks where blocker_id = (select auth.uid()) and blocked_id = p_target
$$;

create function public.my_blocks() returns table (id uuid, first_name text, is_demo boolean, blocked_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select p.id, p.first_name, p.is_demo, b.created_at
  from public.blocks b join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc
$$;

-- Closes a match for both people, for good.
create function public.end_match(p_match uuid) returns void
language sql security definer set search_path = '' as $$
  update public.matches set ended_at = now()
  where id = p_match and (select auth.uid()) in (user_a, user_b) and ended_at is null
$$;

-- Saves a report with what the reporter could see, and blocks the person if asked to.
-- Answers 'saved' or 'limit' (too many reports today; the block still happens).
create function public.report_person(p_target uuid, p_reason text, p_details text default null, p_block boolean default true)
returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  them public.profiles;
  answer text := 'saved';
begin
  perform pg_advisory_xact_lock(hashtextextended(me::text, 2));
  select * into them from public.profiles where id = p_target and id <> me;
  if not found or not exists (select 1 from public.profiles where id = me) then
    raise exception 'Nobody to report' using errcode = '22023';
  end if;
  if (select count(*) from public.reports where reporter_id = me and created_at > now() - interval '1 day') >= 10 then
    answer := 'limit';
  else
    insert into public.reports (reporter_id, reported_id, reported_name, reason, details, evidence)
    values (me, p_target, them.first_name, p_reason, nullif(btrim(p_details), ''), jsonb_build_object(
      'bio', them.bio,
      'note', (select note from public.swipes where swiper_id = p_target and target_id = me),
      'messages', coalesce((
        select jsonb_agg(jsonb_build_object('by_reporter', sender_id = me, 'body', body, 'at', created_at) order by seq)
        from (
          select x.* from public.messages x join public.matches m on m.id = x.match_id
          where m.user_a = least(me, p_target) and m.user_b = greatest(me, p_target)
          order by x.seq desc limit 50
        ) last), '[]'::jsonb)));
  end if;
  if p_block then
    perform public.block_person(p_target);
  end if;
  return answer;
end $$;

-- For the people who read reports. Everyone else is refused.
create function public.am_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_admin()
$$;

create function public.list_reports() returns table (
  id uuid,
  reported_id uuid,
  reported_name text,
  photo_path text,
  is_demo boolean,
  reason text,
  details text,
  evidence jsonb,
  created_at timestamptz,
  outcome text,
  is_paused boolean,
  reports_about integer
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Only for people who read reports' using errcode = '42501';
  end if;
  return query
  select r.id, r.reported_id, r.reported_name, p.photo_path, coalesce(p.is_demo, false), r.reason, r.details, r.evidence,
    r.created_at, r.outcome,
    exists (select 1 from public.suspensions s where s.user_id = r.reported_id),
    (select count(distinct other.reporter_id)::integer from public.reports other where other.reported_id = r.reported_id)
  from public.reports r left join public.profiles p on p.id = r.reported_id
  order by r.closed_at is not null, r.created_at desc
  limit 100;
end $$;

-- Closes a report. "paused" also hides the account from everyone until it is lifted.
create function public.close_report(p_report uuid, p_outcome text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Only for people who read reports' using errcode = '42501';
  end if;
  update public.reports set closed_at = now(), outcome = p_outcome where id = p_report;
  if p_outcome = 'paused' then
    insert into public.suspensions (user_id)
    select reported_id from public.reports where id = p_report and reported_id is not null
    on conflict do nothing;
  end if;
end $$;

create function public.lift_pause(p_person uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Only for people who read reports' using errcode = '42501';
  end if;
  delete from public.suspensions where user_id = p_person;
end $$;

-- College or work email check. Supabase Auth sends the code, so one email service covers this and signing in:
--   1. start_email_check() remembers who asked and for which address.
--   2. The app asks Auth to email a code to that address and types it in beside the normal session. This opens a second,
--      short-lived sign-in that proves who owns the address.
--   3. finish_email_check() is called with that second sign-in. It gives the badge to whoever asked, and removes the
--      empty account that Auth made for the address.
create function private.add_verification(p_user uuid, p_email text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  at_domain text := split_part(p_email, '@', 2);
begin
  if exists (select 1 from public.verifications where email = p_email and user_id <> p_user) then
    return 'taken';
  end if;
  insert into public.verifications (user_id, email, domain, kind)
  values (p_user, p_email, at_domain, case when at_domain ~ '\.(edu|ac|edu\.[a-z]{2}|ac\.[a-z]{2})$' then 'college' else 'work' end)
  on conflict (user_id) do update
    set email = excluded.email, domain = excluded.domain, kind = excluded.kind, verified_at = now();
  return 'verified';
end $$;

-- Answers: 'verified' (it is the confirmed sign-in address already), 'send' with the id of the check, 'open' (an address
-- anyone can get), or 'limit' (too many tries today).
create function public.start_email_check(p_email text) returns table (answer text, check_id uuid)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  address text := lower(btrim(p_email));
  new_id uuid;
begin
  if address is null or address !~ '^[^@\s]+@([a-z0-9-]+\.)+[a-z]{2,}$' or char_length(address) > 254 then
    raise exception 'Not an email address' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = me and completed_at is not null) then
    raise exception 'The profile is not finished' using errcode = '42501';
  end if;
  if exists (select 1 from private.open_mail_domains where domain = split_part(address, '@', 2)) then
    return query select 'open', null::uuid;
    return;
  end if;
  if exists (select 1 from auth.users where id = me and lower(email) = address and email_confirmed_at is not null) then
    return query select private.add_verification(me, address), null::uuid;
    return;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 3));
  if (select count(*) from private.email_checks where user_id = me and created_at > now() - interval '1 day') >= 5 then
    return query select 'limit', null::uuid;
    return;
  end if;
  insert into private.email_checks (user_id, email) values (me, address) returning id into new_id;
  return query select 'send', new_id;
end $$;

-- Answers: 'verified', 'taken' (the address already belongs to another member) or 'expired'.
create function public.finish_email_check(p_check uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  owner_of_address uuid := (select auth.uid());
  asked private.email_checks;
  answer text;
begin
  select c.* into asked from private.email_checks c join auth.users u on lower(u.email) = c.email
  where c.id = p_check and u.id = owner_of_address and u.email_confirmed_at is not null
    and c.created_at > now() - interval '1 hour';
  if not found then
    return 'expired';
  end if;
  if exists (select 1 from public.profile_private where id = owner_of_address and id <> asked.user_id) then
    return 'taken';
  end if;
  answer := private.add_verification(asked.user_id, asked.email);
  delete from private.email_checks where id = p_check;
  -- Only an account that holds nothing: no consent and no answers.
  delete from auth.users u where u.id = owner_of_address and u.id <> asked.user_id
    and not exists (select 1 from public.profiles where id = u.id)
    and not exists (select 1 from public.profile_private where id = u.id)
    and not exists (select 1 from public.consents where user_id = u.id);
  return answer;
end $$;

-- Deletes the signed-in person's account and everything that belongs to it. The app deletes the photo files first,
-- because the database can't, and this refuses until they are gone.
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if exists (select 1 from storage.objects
      where bucket_id = 'profile-photos' and name in (me || '/1.jpg', me || '/2.jpg')) then
    raise exception 'Delete the photos first' using errcode = '55000';
  end if;
  delete from public.waitlist w using auth.users u where u.id = me and w.email = lower(u.email);
  delete from auth.users where id = me;
end $$;

-- Every night: removes what is no longer needed. The privacy page promises these times.
create function private.clean_up() returns void
language sql security definer set search_path = '' as $$
  delete from public.matches where ended_at < now() - interval '90 days';
  delete from public.reports where created_at < now() - interval '1 year';
  delete from private.email_checks where created_at < now() - interval '1 day';
  -- Addresses that were typed in but never confirmed.
  delete from auth.users u where u.email_confirmed_at is null and u.phone_confirmed_at is null
    and u.last_sign_in_at is null and u.created_at < now() - interval '7 days'
    and not exists (select 1 from public.profiles where id = u.id);
$$;
create extension if not exists pg_cron;
select cron.schedule('clean-up', '30 21 * * *', 'select private.clean_up()'); -- 3:00 in India

revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.can_see_photo(text), private.can_see_online(text), private.is_open(public.matches)
  to authenticated;
revoke all on function public.discover(integer), public.my_matches(), public.matched_person(uuid),
  public.save_person(uuid), public.my_saved(), public.block_person(uuid), public.unblock_person(uuid),
  public.my_blocks(), public.end_match(uuid), public.report_person(uuid, text, text, boolean), public.am_admin(),
  public.list_reports(), public.close_report(uuid, text), public.lift_pause(uuid), public.start_email_check(text),
  public.finish_email_check(uuid), public.delete_account() from public, anon;
grant execute on function public.discover(integer), public.my_matches(), public.matched_person(uuid),
  public.save_person(uuid), public.my_saved(), public.block_person(uuid), public.unblock_person(uuid),
  public.my_blocks(), public.end_match(uuid), public.report_person(uuid, text, text, boolean), public.am_admin(),
  public.list_reports(), public.close_report(uuid, text), public.lift_pause(uuid), public.start_email_check(text),
  public.finish_email_check(uuid), public.delete_account() to authenticated;

-- To undo (deletes every saved profile, block, report and badge, and opens ended matches again):
--   select cron.unschedule('clean-up');
--   drop trigger announce_end on public.matches;
--   drop function public.save_person(uuid), public.my_saved(), public.block_person(uuid), public.unblock_person(uuid),
--     public.my_blocks(), public.end_match(uuid), public.report_person(uuid, text, text, boolean), public.am_admin(),
--     public.list_reports(), public.close_report(uuid, text), public.lift_pause(uuid), public.start_email_check(text),
--     public.finish_email_check(uuid), public.delete_account(), private.clean_up(), private.add_verification(uuid, text);
--   Drop discover, my_matches, matched_person and private.compare, then run them, can_meet, swipe, other_in,
--   can_see_online, can_see_photo, restart_samples and the "read own" rule on matches from
--   20261226195155_matches_and_chat.sql again, with their grants.
--   drop view private.open_matches;
--   drop table public.favorites, public.blocks, public.reports, public.suspensions, public.verifications,
--     private.admins, private.email_checks, private.open_mail_domains;
--   drop function private.is_open(public.matches), private.is_admin(), private.announce_match(),
--     private.announce_block(), private.announce_suspension();
--   alter table public.matches drop column ended_at;
