-- Matches and chat (build step 4), and "I found my roommate".
-- A match exists only because two people sent each other a key. Nobody can create one, and messages are open only to
-- the two people in it.

alter table private.scoring add column messages_a_minute smallint not null default 30;

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null references public.profiles (id) on delete cascade,
  user_b uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint one_match_a_pair unique (user_a, user_b),
  constraint pair_in_order check (user_a < user_b)
);
create index matches_user_b_idx on public.matches (user_b);

-- How far each person has read. Empty means they have never opened the chat, so the match is new to them.
-- Closed to the browser, so nobody can see whether the other person has read a message.
create table public.conversations (
  match_id uuid primary key references public.matches (id) on delete cascade,
  read_a bigint,
  read_b bigint
);

-- The sender's device picks the id, so sending again after a lost connection can't add a message twice.
create table public.messages (
  id uuid primary key,
  seq bigint generated always as identity,
  match_id uuid not null references public.conversations (match_id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (body ~ '\S' and char_length(body) <= 1000),
  created_at timestamptz not null default now()
);
create unique index messages_match_id_seq_idx on public.messages (match_id, seq);
create index messages_sender_id_idx on public.messages (sender_id, created_at);

-- People who found a roommate. While someone is here, nobody meets them in the deck and they see no deck either.
create table public.found_roommates (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  match_id uuid references public.matches (id) on delete set null,
  through_app boolean not null,
  found_at timestamptz not null default now()
);
create index found_roommates_match_id_idx on public.found_roommates (match_id);

alter table public.matches enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.found_roommates enable row level security;

create policy "read own" on public.matches for select to authenticated
  using ((select auth.uid()) in (user_a, user_b));
create policy "read own chats" on public.messages for select to authenticated
  using (match_id in (select id from public.matches));
create policy "read own" on public.found_roommates for select to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.matches, public.conversations, public.messages, public.found_roommates
  from public, anon, authenticated;
grant select on public.matches, public.messages, public.found_roommates to authenticated;

-- Live updates. A device hears only that something changed in a chat, and then loads it through the rules above.
create function private.tell(p_match public.matches) returns void
language sql security definer set search_path = '' as $$
  select realtime.send(jsonb_build_object('match', p_match.id), 'news', 'user:' || person, true)
  from unnest(array[p_match.user_a, p_match.user_b]) person
$$;

create function private.open_conversation() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.conversations (match_id) values (new.id);
  perform private.tell(new);
  return null;
end $$;
create trigger open_conversation after insert on public.matches
  for each row execute function private.open_conversation();

create function private.announce_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.tell(m) from public.matches m where m.id = new.match_id;
  return null;
end $$;
create trigger announce_message after insert on public.messages
  for each row execute function private.announce_message();

-- Two keys make a match. The lock is for two people who send each other a key at the same instant: without it,
-- each could miss the other's key and the match would never appear.
create function private.match_keys() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  a uuid := least(new.swiper_id, new.target_id);
  b uuid := greatest(new.swiper_id, new.target_id);
begin
  perform pg_advisory_xact_lock(hashtextextended(a::text || b::text, 1));
  if exists (select 1 from public.swipes
      where swiper_id = new.target_id and target_id = new.swiper_id and action in ('key', 'super')) then
    insert into public.matches (user_a, user_b) values (a, b) on conflict do nothing;
  end if;
  return null;
end $$;
create trigger match_keys after insert or update on public.swipes
  for each row when (new.action in ('key', 'super')) execute function private.match_keys();

-- People who sent each other a key before matches existed.
insert into public.matches (user_a, user_b)
select one.swiper_id, one.target_id
from public.swipes one join public.swipes two on two.swiper_id = one.target_id and two.target_id = one.swiper_id
where one.swiper_id < one.target_id and one.action in ('key', 'super') and two.action in ('key', 'super');

-- As before, and now without people who found a roommate.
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
    and (not them.is_demo or exists (select 1 from private.testers t where t.user_id = p_me))
$$;

-- What someone may see about each of the given people, with scores. The caller decides who may be in the list.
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
  occupation_score integer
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
    round(food_fit * 100)::integer, round(occupation_fit * 100)::integer
  from people
  cross join scoring
$$;

-- The same deck as before. The scoring moved to private.compare(), so that a match shows the same numbers.
create or replace function public.discover(p_limit integer default 20) returns table (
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

-- As before, and now answers 'matched' when the other person had already sent a key.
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
      or earlier.created_at >= now() - make_interval(days => rules.skipped_return_days)) then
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

-- The other person in one of the signed-in person's matches. Nothing for a match they are not in.
create function private.other_in(p_match uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select case when user_a = auth.uid() then user_b else user_a end
  from public.matches where id = p_match and auth.uid() in (user_a, user_b)
$$;

-- Everyone the signed-in person matched with, latest news first.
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
    from public.matches m join public.conversations c on c.match_id = m.id
    where auth.uid() in (m.user_a, m.user_b)
  )
  select mine.id, mine.created_at,
    them.id, them.first_name, them.age, them.occupation, them.college, them.company, them.job_title, them.photo_path,
    them.is_demo, them.score,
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

-- The full profile of someone the signed-in person matched with. It stays open after either of them changes their search.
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
  occupation_score integer
)
language sql stable security definer set search_path = '' as $$
  select * from private.compare(auth.uid(), array[private.other_in(p_match)])
$$;

-- Saves one message and returns it. Sending the same id again returns the first one.
create function public.send_message(p_match uuid, p_id uuid, p_body text) returns public.messages
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  saved public.messages;
begin
  if private.other_in(p_match) is null then
    raise exception 'Not your chat' using errcode = '42501';
  end if;
  -- One at a time in each chat, so messages get their numbers in the order they become visible.
  perform 1 from public.conversations where match_id = p_match for update;
  select * into saved from public.messages where id = p_id and match_id = p_match and sender_id = me;
  if found then
    return saved;
  end if;
  if (select count(*) from public.messages where sender_id = me and created_at > now() - interval '1 minute')
      >= (select messages_a_minute from private.scoring order by version desc limit 1) then
    raise exception 'Too many messages' using errcode = 'PT429';
  end if;
  insert into public.messages (id, match_id, sender_id, body)
  values (p_id, p_match, me, regexp_replace(p_body, '^\s+|\s+$', '', 'g'))
  returning * into saved;
  return saved;
end $$;

-- Marks everything in a chat as read by the signed-in person.
create function public.read_chat(p_match uuid) returns void
language sql security definer set search_path = '' as $$
  update public.conversations c
  set read_a = case when m.user_a = auth.uid() then news.seq else c.read_a end,
      read_b = case when m.user_b = auth.uid() then news.seq else c.read_b end
  from public.matches m,
    (select coalesce(max(seq), 0) as seq from public.messages where match_id = p_match) news
  where m.id = p_match and c.match_id = p_match and auth.uid() in (m.user_a, m.user_b)
$$;

-- Hides the signed-in person from discovery. p_match is the person they found here, or empty for someone else.
create function public.found_roommate(p_match uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_match is not null and private.other_in(p_match) is null then
    raise exception 'Not your match' using errcode = '42501';
  end if;
  insert into public.found_roommates (user_id, match_id, through_app) values (auth.uid(), p_match, p_match is not null)
  on conflict (user_id) do update
    set match_id = excluded.match_id, through_app = excluded.through_app, found_at = now();
end $$;

create function public.look_again() returns void
language sql security definer set search_path = '' as $$
  delete from public.found_roommates where user_id = auth.uid()
$$;

-- For testers: a sample person answers the last message, because nobody can sign in as them.
create function public.sample_reply(p_match uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  sample uuid := private.other_in(p_match);
  lines text[] := array[
    'Hey! 👋 Great to match with you! (I’m a sample person, so my replies are ready-made.)',
    'Are you looking for a room or a roommate?',
    'Sounds good! Want to compare budgets?',
    'I’d like to move in next month. What about you?',
    'Shall we look at a few flats this weekend? 🏠'];
  answered integer;
begin
  if not exists (select 1 from public.profiles where id = sample and is_demo) then
    raise exception 'Only sample people answer by themselves' using errcode = '42501';
  end if;
  perform 1 from public.conversations where match_id = p_match for update;
  if (select sender_id from public.messages where match_id = p_match order by seq desc limit 1) = auth.uid() then
    select count(*) into answered from public.messages where match_id = p_match and sender_id = sample;
    insert into public.messages (id, match_id, sender_id, body)
    values (gen_random_uuid(), p_match, sample, lines[answered % cardinality(lines) + 1]);
  end if;
end $$;

-- As before, and now also ends matches and chats with sample people.
create or replace function public.restart_samples() returns void
language sql security definer set search_path = '' as $$
  delete from public.matches m using public.profiles p
  where auth.uid() in (m.user_a, m.user_b) and p.id in (m.user_a, m.user_b) and p.is_demo;
  delete from public.swipes s using public.profiles p
  where s.swiper_id = (select auth.uid()) and p.id = s.target_id and p.is_demo
$$;

-- The current photo of anyone you may meet or have matched with.
create or replace function private.can_see_photo(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.photo_path = p_name and (
      exists (select 1 from private.can_meet((select auth.uid()), p.id))
      or exists (select 1 from public.matches m
        where m.user_a = least(p.id, (select auth.uid())) and m.user_b = greatest(p.id, (select auth.uid())))))
$$;

-- Live channels. "user:<id>" brings news to that person only. "online:<id>" shows that person's matches that they
-- are online, and only that person can appear in it.
create function private.can_see_online(p_topic text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_topic = 'online:' || auth.uid() or exists (
    select 1 from public.matches where auth.uid() in (user_a, user_b)
      and p_topic = 'online:' || case when user_a = auth.uid() then user_b else user_a end)
$$;
create policy "hear own news" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and (select realtime.topic()) = 'user:' || (select auth.uid()));
create policy "see matches online" on realtime.messages for select to authenticated
  using (extension = 'presence' and (select private.can_see_online((select realtime.topic()))));
create policy "appear online" on realtime.messages for insert to authenticated
  with check (extension = 'presence' and (select realtime.topic()) = 'online:' || (select auth.uid()));

revoke all on function private.tell(public.matches), private.open_conversation(), private.announce_message(),
  private.match_keys(), private.compare(uuid, uuid[]), private.other_in(uuid), private.can_see_online(text)
  from public, anon, authenticated;
grant execute on function private.can_see_online(text) to authenticated;
revoke all on function public.my_matches(), public.matched_person(uuid), public.send_message(uuid, uuid, text),
  public.read_chat(uuid), public.found_roommate(uuid), public.look_again(), public.sample_reply(uuid) from public, anon;
grant execute on function public.my_matches(), public.matched_person(uuid), public.send_message(uuid, uuid, text),
  public.read_chat(uuid), public.found_roommate(uuid), public.look_again(), public.sample_reply(uuid) to authenticated;

-- To undo (deletes every match and message):
--   drop policy "hear own news" on realtime.messages; drop policy "see matches online" on realtime.messages;
--   drop policy "appear online" on realtime.messages;
--   drop trigger match_keys on public.swipes;
--   drop function public.my_matches(), public.matched_person(uuid), public.send_message(uuid, uuid, text),
--     public.read_chat(uuid), public.found_roommate(uuid), public.look_again(), public.sample_reply(uuid);
--   Run can_meet, discover, swipe, restart_samples and can_see_photo from 20261226184049_discover_roommates.sql again,
--   with "create or replace".
--   drop table public.found_roommates, public.messages, public.conversations, public.matches;
--   drop function private.tell, private.open_conversation(), private.announce_message(), private.match_keys(),
--     private.compare(uuid, uuid[]), private.other_in(uuid), private.can_see_online(text);
--   alter table private.scoring drop column messages_a_minute;
