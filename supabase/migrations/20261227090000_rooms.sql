-- Rooms (stage 2, step 1): listings of three kinds with photos, a feed, saved rooms, and asking about a room.
-- As with people, the browser never reads another person's rows. It calls functions that decide who may see what.
-- Asking about a room is a key to its owner. If the owner accepts, that is their key back, and the two match and can chat.

alter table private.scoring
  add column rooms_a_person smallint not null default 3,
  add column room_requests_a_day smallint not null default 20,
  add column room_open_days smallint not null default 45;

create table public.room_listings (
  id uuid primary key, -- picked by the owner's device, so sending again after a lost connection can't add it twice
  owner_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('have', 'need', 'together')),
  title text not null check (title = btrim(title) and char_length(title) between 5 and 80),
  description text check (description = btrim(description) and char_length(description) between 1 and 1000),
  rent integer not null check (rent between 1000 and 200000), -- one person's share a month; the most they pay if they have no flat
  deposit integer check (deposit between 0 and 1000000),
  city text not null,
  area_ids smallint[] not null check (cardinality(area_ids) between 1 and 5),
  room_type text check (room_type in ('private', 'shared')),
  occupancy smallint check (occupancy between 2 and 10), -- how many people live there when it is full
  open_to text[] not null check (cardinality(open_to) between 1 and 3 and open_to <@ array['woman', 'man', 'other']),
  move_in date not null, -- free from, or wants to move
  is_open boolean not null default true,
  fresh_until date not null, -- hidden after this day, until the owner says that it is still true
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint a_flat_has_details check (
    case kind
      when 'have' then cardinality(area_ids) = 1 and room_type is not null and occupancy is not null
      when 'need' then deposit is null and room_type is null and occupancy is null
      else deposit is null and room_type is null and occupancy is not null
    end)
);
create index room_listings_owner_id_idx on public.room_listings (owner_id);
create index room_listings_open_idx on public.room_listings (city, fresh_until) where is_open;

-- "sample/..." pictures are part of the app and belong to sample people only.
create table public.room_images (
  room_id uuid not null references public.room_listings (id) on delete cascade,
  position smallint not null check (position between 1 and 6),
  path text not null check (path ~ '^([0-9a-f-]{36}/[0-9a-f-]{36}\.jpg|sample/[a-z0-9-]+)$'),
  primary key (room_id, position)
);
create index room_images_path_idx on public.room_images (path);

create table public.room_amenities (
  room_id uuid not null references public.room_listings (id) on delete cascade,
  amenity text not null check (amenity in ('wifi', 'furnished', 'ac', 'washing', 'fridge', 'kitchen', 'geyser', 'water',
    'power', 'lift', 'parking', 'balcony', 'bathroom', 'cook', 'cleaning', 'security')),
  primary key (room_id, amenity)
);

create table public.saved_rooms (
  user_id uuid not null references public.profiles (id) on delete cascade,
  room_id uuid not null references public.room_listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, room_id)
);
create index saved_rooms_room_id_idx on public.saved_rooms (room_id);

create table public.room_requests (
  room_id uuid not null references public.room_listings (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  note text check (note = btrim(note) and char_length(note) between 1 and 300),
  created_at timestamptz not null default now(),
  answer text check (answer in ('accepted', 'declined')),
  primary key (room_id, sender_id)
);
create index room_requests_sender_id_idx on public.room_requests (sender_id, created_at);

create trigger check_areas before insert or update on public.room_listings
  for each row execute function public.check_areas();

-- What stops two people from meeting through a room, in whichever direction they find each other.
create function private.can_talk(p_me uuid, p_other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from public.found_roommates f where f.user_id in (p_me, p_other))
    and not exists (select 1 from public.suspensions s where s.user_id in (p_me, p_other))
    and not exists (select 1 from public.blocks b
      where (b.blocker_id, b.blocked_id) in ((p_me, p_other), (p_other, p_me)))
    and not exists (select 1 from public.matches m
      where m.user_a = least(p_me, p_other) and m.user_b = greatest(p_me, p_other) and m.ended_at is not null)
    and (not exists (select 1 from public.profiles p where p.id = p_other and p.is_demo)
      or exists (select 1 from private.testers t where t.user_id = p_me))
$$;

-- The open rooms someone may see. The listing says who the owner wants to live with, and the viewer's own search says
-- who they are comfortable with. People who blocked each other or ended their match don't meet here again.
create function private.open_rooms(p_me uuid, p_room uuid default null) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select r.id
  from public.room_listings r
  join public.profiles me on me.id = p_me
  join public.preferences my_search on my_search.id = p_me
  join public.profiles owner on owner.id = r.owner_id
  where (p_room is null or r.id = p_room)
    and r.owner_id <> p_me
    and r.is_open
    and r.fresh_until >= (now() at time zone 'Asia/Kolkata')::date
    and r.city = my_search.city
    and me.completed_at is not null
    and owner.completed_at is not null
    and me.gender = any (r.open_to)
    and owner.gender = any (my_search.open_to)
    and private.can_talk(p_me, r.owner_id)
$$;

-- Whether someone may see a person because of a room: it is that person's room, or that person asked about theirs.
create function private.met_through_room(p_me uuid, p_other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_listings r
      where r.owner_id = p_other and exists (select 1 from private.open_rooms(p_me, r.id)))
    or (private.can_talk(p_me, p_other) and exists (select 1
      from public.room_requests q join public.room_listings r on r.id = q.room_id
      where r.owner_id = p_me and q.sender_id = p_other and q.answer is null))
$$;

-- One room as the app shows it. "waiting", "is_open" and "is_stale" matter only to its owner.
create type public.room_card as (
  id uuid,
  kind text,
  title text,
  description text,
  rent integer,
  deposit integer,
  area_ids smallint[],
  room_type text,
  occupancy smallint,
  open_to text[],
  move_in date,
  created_at timestamptz,
  amenities text[],
  photos text[],
  owner_id uuid,
  owner_name text,
  owner_age integer,
  owner_photo text,
  owner_verified text,
  is_demo boolean,
  score integer,
  is_mine boolean,
  is_match boolean,
  is_saved boolean,
  my_request text,
  is_open boolean,
  is_stale boolean,
  waiting integer
);

-- The given rooms as the given person sees them. The caller decides which rooms may be in the list.
create function private.show_rooms(p_me uuid, p_rooms uuid[]) returns setof public.room_card
language sql stable security definer set search_path = '' as $$
  select r.id, r.kind, r.title, r.description, r.rent, r.deposit, r.area_ids, r.room_type, r.occupancy, r.open_to,
    r.move_in, r.created_at,
    array(select a.amenity from public.room_amenities a where a.room_id = r.id order by a.amenity),
    array(select i.path from public.room_images i where i.room_id = r.id order by i.position),
    owner.id, owner.first_name, owner.age, owner.photo_path, owner.verified_kind, owner.is_demo, owner.score,
    r.owner_id = p_me,
    exists (select 1 from private.open_matches m
      where m.user_a = least(p_me, r.owner_id) and m.user_b = greatest(p_me, r.owner_id)),
    exists (select 1 from public.saved_rooms s where s.user_id = p_me and s.room_id = r.id),
    -- The person who asked is not told about a no.
    (select 'sent' from public.room_requests q where q.room_id = r.id and q.sender_id = p_me),
    r.is_open,
    r.fresh_until < (now() at time zone 'Asia/Kolkata')::date,
    case when r.owner_id = p_me then (select count(*)::integer from public.room_requests q
      where q.room_id = r.id and q.answer is null and private.can_talk(p_me, q.sender_id)) else 0 end
  from public.room_listings r
  join private.compare(p_me, array(select owner_id from public.room_listings where id = any (p_rooms))) owner
    on owner.id = r.owner_id
  where r.id = any (p_rooms)
$$;

-- The room feed. p_sort: 'best' (match score), 'new' or 'cheap'.
create function public.find_rooms(
  p_kind text default null,
  p_max_rent integer default null,
  p_room_type text default null,
  p_nearby boolean default false,
  p_amenities text[] default '{}',
  p_sort text default 'best',
  p_limit integer default 24,
  p_offset integer default 0
) returns setof public.room_card
language sql stable security definer set search_path = '' as $$
  select shown.*
  from private.show_rooms((select auth.uid()), array(
    select r.id
    from private.open_rooms((select auth.uid())) open (id)
    join public.room_listings r on r.id = open.id
    where (p_kind is null or r.kind = p_kind)
      and (p_max_rent is null or r.rent <= p_max_rent)
      and (p_room_type is null or r.room_type = p_room_type)
      and (p_nearby is not true or exists (
        select 1 from public.preferences mine
        join public.localities a on a.id = any (mine.area_ids)
        join public.localities b on b.city = a.city and b.zone = a.zone
        where mine.id = (select auth.uid()) and b.id = any (r.area_ids)))
      and not exists (select 1 from unnest(p_amenities) wanted (amenity) where not exists (
        select 1 from public.room_amenities has where has.room_id = r.id and has.amenity = wanted.amenity))
  )) shown
  order by
    case when p_sort = 'cheap' then shown.rent end,
    case when p_sort = 'best' then shown.score end desc,
    shown.created_at desc, shown.id
  limit least(greatest(p_limit, 1), 50) offset greatest(p_offset, 0)
$$;

-- One room: an open one the signed-in person may see, or their own.
create function public.room(p_room uuid) returns setof public.room_card
language sql stable security definer set search_path = '' as $$
  select * from private.show_rooms((select auth.uid()), array(
    select private.open_rooms((select auth.uid()), p_room)
    union select id from public.room_listings where id = p_room and owner_id = (select auth.uid())))
$$;

create function public.my_rooms() returns setof public.room_card
language sql stable security definer set search_path = '' as $$
  select * from private.show_rooms((select auth.uid()),
    array(select id from public.room_listings where owner_id = (select auth.uid()))) shown
  order by shown.created_at desc
$$;

create function public.my_saved_rooms() returns setof public.room_card
language sql stable security definer set search_path = '' as $$
  select shown.*
  from private.show_rooms((select auth.uid()), array(
    select s.room_id from public.saved_rooms s
    where s.user_id = (select auth.uid()) and exists (select 1 from private.open_rooms(s.user_id, s.room_id)))) shown
  join public.saved_rooms s on s.room_id = shown.id and s.user_id = (select auth.uid())
  order by s.created_at desc, shown.id
$$;

-- The full profile of a room's owner, or of someone who asked about the signed-in person's room.
create function public.room_person(p_person uuid) returns table (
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
  select * from private.compare((select auth.uid()),
    case when private.met_through_room((select auth.uid()), p_person) then array[p_person] else '{}' end)
$$;

-- Publishes a room or changes one. The kind stays what it was. The city is the one the person searches in.
-- Answers 'saved' or 'full' (too many rooms already).
create function public.post_room(
  p_room uuid,
  p_kind text,
  p_title text,
  p_description text,
  p_rent integer,
  p_deposit integer,
  p_area_ids smallint[],
  p_room_type text,
  p_occupancy smallint,
  p_open_to text[],
  p_move_in date,
  p_amenities text[],
  p_photos text[]
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  rules private.scoring;
  today date := (now() at time zone 'Asia/Kolkata')::date;
  earlier public.room_listings;
begin
  if not exists (select 1 from public.profiles where id = me and completed_at is not null)
     or exists (select 1 from public.suspensions where user_id = me) then
    raise exception 'This account can''t publish a room' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(me::text, 4));
  select * into rules from private.scoring order by version desc limit 1;
  select * into earlier from public.room_listings where id = p_room;
  if found and (earlier.owner_id <> me or earlier.kind is distinct from p_kind) then
    raise exception 'Not your room' using errcode = '42501';
  end if;
  if earlier.id is null and (select count(*) from public.room_listings where owner_id = me) >= rules.rooms_a_person then
    return 'full';
  end if;
  if p_move_in is null or p_move_in > today + 366 or (earlier.id is null and p_move_in < today) then
    raise exception 'Not a possible date' using errcode = '23514';
  end if;
  if exists (select 1 from unnest(p_photos) photo where not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'room-photos' and o.name = photo and o.name like me::text || '/%')) then
    raise exception 'A photo is missing' using errcode = '23514';
  end if;

  insert into public.room_listings (id, owner_id, kind, title, description, rent, deposit, city, area_ids, room_type,
    occupancy, open_to, move_in, fresh_until)
  select p_room, me, p_kind, btrim(p_title), nullif(btrim(p_description), ''), p_rent, p_deposit, s.city, p_area_ids,
    p_room_type, p_occupancy, p_open_to, p_move_in, today + rules.room_open_days
  from public.preferences s where s.id = me
  on conflict (id) do update set title = excluded.title, description = excluded.description, rent = excluded.rent,
    deposit = excluded.deposit, city = excluded.city, area_ids = excluded.area_ids, room_type = excluded.room_type,
    occupancy = excluded.occupancy, open_to = excluded.open_to, move_in = excluded.move_in,
    fresh_until = excluded.fresh_until, updated_at = now();

  delete from public.room_amenities where room_id = p_room;
  insert into public.room_amenities (room_id, amenity) select distinct p_room, unnest(p_amenities);
  delete from public.room_images where room_id = p_room;
  insert into public.room_images (room_id, position, path)
  select p_room, place, photo from unnest(p_photos) with ordinality as given (photo, place);
  return 'saved';
end $$;

-- Hides a room, or shows it again for another while. Answers whether it was there.
create function public.set_room_open(p_room uuid, p_open boolean) returns boolean
language sql security definer set search_path = '' as $$
  with changed as (
    update public.room_listings set is_open = p_open,
      fresh_until = (now() at time zone 'Asia/Kolkata')::date
        + (select room_open_days from private.scoring order by version desc limit 1)
    where id = p_room and owner_id = (select auth.uid())
    returning 1
  )
  select exists (select 1 from changed)
$$;

-- Tells someone's devices that something changed about their rooms. It never says what.
create function private.tell_about_rooms(p_person uuid) returns void
language sql security definer set search_path = '' as $$
  select realtime.send('{}'::jsonb, 'rooms', 'user:' || p_person, true)
$$;

-- A key from one person to another that also counts after a skip. The match_keys trigger makes the match.
create function private.give_key(p_from uuid, p_to uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.swipes (swiper_id, target_id, action) values (p_from, p_to, 'key')
  on conflict (swiper_id, target_id) do update set action = 'key', note = null, created_at = now()
    where swipes.action = 'pass';
  return exists (select 1 from private.open_matches where user_a = least(p_from, p_to) and user_b = greatest(p_from, p_to));
end $$;

-- Asks about a room. The owner sees who asked and the note. Answers: 'sent', 'matched' (the owner had already sent a
-- key), 'already', 'unavailable' or 'limit' (too many today).
create function public.ask_about_room(p_room uuid, p_note text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  owner uuid;
  is_match boolean;
begin
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
  select r.owner_id into owner from private.open_rooms(me, p_room) open (id) join public.room_listings r on r.id = open.id;
  if not found then
    return 'unavailable';
  end if;
  if exists (select 1 from public.room_requests where room_id = p_room and sender_id = me) then
    return 'already';
  end if;
  if (select count(*) from public.room_requests
      where sender_id = me and created_at >= date_trunc('day', now(), 'Asia/Kolkata'))
      >= (select room_requests_a_day from private.scoring order by version desc limit 1) then
    return 'limit';
  end if;
  is_match := private.give_key(me, owner);
  insert into public.room_requests (room_id, sender_id, note, answer)
  values (p_room, me, nullif(btrim(p_note), ''), case when is_match then 'accepted' end);
  perform private.tell_about_rooms(owner);
  return case when is_match then 'matched' else 'sent' end;
end $$;

-- People who wait for an answer about the signed-in person's rooms, longest wait first.
create function public.my_room_requests() returns table (
  room_id uuid,
  room_title text,
  asked_at timestamptz,
  note text,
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
  verified_kind text
)
language sql stable security definer set search_path = '' as $$
  with asked as (
    select q.room_id, r.title, q.created_at, q.note, q.sender_id
    from public.room_requests q join public.room_listings r on r.id = q.room_id
    where r.owner_id = (select auth.uid()) and q.answer is null and private.can_talk(r.owner_id, q.sender_id)
  )
  select asked.room_id, asked.title, asked.created_at, asked.note, them.id, them.first_name, them.age, them.occupation,
    them.college, them.company, them.job_title, them.photo_path, them.is_demo, them.score, them.verified_kind
  from asked
  join private.compare((select auth.uid()), array(select sender_id from asked)) them on them.id = asked.sender_id
  order by asked.created_at, them.id
$$;

-- The owner's answer. Accepting makes the match. The other person is not told about a no.
-- Answers 'matched', 'declined' or 'unavailable'.
create function public.answer_room_request(p_room uuid, p_sender uuid, p_accept boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if not exists (select 1 from public.room_requests q join public.room_listings r on r.id = q.room_id
      where q.room_id = p_room and q.sender_id = p_sender and q.answer is null and r.owner_id = me)
     or not private.can_talk(me, p_sender) then
    return 'unavailable';
  end if;
  if not p_accept then
    update public.room_requests set answer = 'declined' where room_id = p_room and sender_id = p_sender;
    return 'declined';
  end if;
  perform private.give_key(me, p_sender);
  return 'matched';
end $$;

-- However two people match, in the deck or through a room, their open questions about each other's rooms are answered.
create function private.settle_room_requests() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.room_requests q set answer = 'accepted' from public.room_listings r
  where r.id = q.room_id and q.answer is null
    and (r.owner_id, q.sender_id) in ((new.user_a, new.user_b), (new.user_b, new.user_a));
  return null;
end $$;
create trigger settle_room_requests after insert on public.matches
  for each row execute function private.settle_room_requests();

-- For testers: two sample people ask about a new room, because nobody can sign in as them.
create function private.sample_room_requests() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.room_requests (room_id, sender_id, note)
  select new.id, p.id, case row_number() over (order by p.id)
    when 1 then 'Hi! This looks great. Could I come and see it this weekend?' else 'Is it still available? I can move soon.' end
  from public.profiles p
  where p.is_demo and exists (select 1 from private.open_rooms(p.id, new.id))
    and not exists (select 1 from public.matches m
      where m.user_a = least(p.id, new.owner_id) and m.user_b = greatest(p.id, new.owner_id))
  order by p.id limit 2;
  insert into public.swipes (swiper_id, target_id, action)
  select sender_id, new.owner_id, 'key' from public.room_requests where room_id = new.id
  on conflict do nothing;
  return null;
end $$;
create function private.is_tester(p_person uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.testers where user_id = p_person)
$$;
create trigger sample_room_requests after insert on public.room_listings
  for each row when (private.is_tester(new.owner_id)) execute function private.sample_room_requests();

-- As before, and now also forgets questions to and from sample people.
create or replace function public.restart_samples() returns void
language sql security definer set search_path = '' as $$
  delete from public.blocks b using public.profiles p
  where b.blocker_id = (select auth.uid()) and p.id = b.blocked_id and p.is_demo;
  delete from public.matches m using public.profiles p
  where auth.uid() in (m.user_a, m.user_b) and p.id in (m.user_a, m.user_b) and p.is_demo;
  delete from public.swipes s using public.profiles p
  where s.swiper_id = (select auth.uid()) and p.id = s.target_id and p.is_demo;
  delete from public.room_requests q using public.room_listings r, public.profiles p
  where r.id = q.room_id and p.id = r.owner_id and p.is_demo and q.sender_id = (select auth.uid());
  update public.room_requests q set answer = null from public.room_listings r, public.profiles p
  where r.id = q.room_id and r.owner_id = (select auth.uid()) and p.id = q.sender_id and p.is_demo;
$$;

-- As before, and now also for people who meet through a room.
create or replace function private.can_see_photo(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.photo_path = p_name and (
      exists (select 1 from private.can_meet((select auth.uid()), p.id))
      or exists (select 1 from private.open_matches m
        where m.user_a = least(p.id, (select auth.uid())) and m.user_b = greatest(p.id, (select auth.uid())))
      or private.met_through_room((select auth.uid()), p.id)
      or (private.is_admin() and exists (select 1 from public.reports r where r.reported_id = p.id))))
$$;

-- As before, and now with the reported person's rooms.
create or replace function public.report_person(p_target uuid, p_reason text, p_details text default null, p_block boolean default true)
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
      -- Rooms the reporter can see or asked about, and what the reported person wrote about the reporter's own rooms.
      'rooms', coalesce((
        select jsonb_agg(jsonb_build_object('title', title, 'description', description, 'rent', rent, 'deposit', deposit)
          order by created_at)
        from public.room_listings
        where owner_id = p_target and (exists (select 1 from private.open_rooms(me, room_listings.id))
          or exists (select 1 from public.room_requests q where q.room_id = room_listings.id and q.sender_id = me))),
        '[]'::jsonb),
      'room_notes', coalesce((
        select jsonb_agg(q.note order by q.created_at)
        from public.room_requests q join public.room_listings r on r.id = q.room_id
        where r.owner_id = me and q.sender_id = p_target and q.note is not null), '[]'::jsonb),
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

-- As before, and now also waits until the room photos are gone.
create or replace function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if exists (select 1 from storage.objects
      where bucket_id in ('profile-photos', 'room-photos') and name like me::text || '/%') then
    raise exception 'Delete the photos first' using errcode = '55000';
  end if;
  delete from public.waitlist w using auth.users u where u.id = me and w.email = lower(u.email);
  delete from auth.users where id = me;
end $$;

-- Room photos: private, one folder for each person, and a limit on how many files fit in it.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('room-photos', 'room-photos', false, 1048576, array['image/jpeg']);

create function private.can_add_room_photo(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.jpg$')
    and exists (select 1 from public.profiles where id = (select auth.uid()) and completed_at is not null)
    and (select count(*) from storage.objects
      where bucket_id = 'room-photos' and name like (select auth.uid())::text || '/%') < 40
$$;
create function private.can_see_room_photo(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.room_images i
    where i.path = p_name and exists (select 1 from private.open_rooms((select auth.uid()), i.room_id)))
$$;

create policy "read own room photos" on storage.objects for select to authenticated
  using (bucket_id = 'room-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "see photos of open rooms" on storage.objects for select to authenticated
  using (bucket_id = 'room-photos' and private.can_see_room_photo(name));
create policy "add own room photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'room-photos' and private.can_add_room_photo(name));
create policy "delete own room photos" on storage.objects for delete to authenticated
  using (bucket_id = 'room-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Whether the signed-in person may save this room.
create function private.can_see_room(p_room uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from private.open_rooms((select auth.uid()), p_room))
$$;

alter table public.room_listings enable row level security;
alter table public.room_images enable row level security;
alter table public.room_amenities enable row level security;
alter table public.saved_rooms enable row level security;
alter table public.room_requests enable row level security;

create policy "read own" on public.room_listings for select to authenticated using (owner_id = (select auth.uid()));
create policy "remove own" on public.room_listings for delete to authenticated using (owner_id = (select auth.uid()));
create policy "read own" on public.saved_rooms for select to authenticated using (user_id = (select auth.uid()));
create policy "add own" on public.saved_rooms for insert to authenticated
  with check (user_id = (select auth.uid()) and private.can_see_room(room_id));
create policy "remove own" on public.saved_rooms for delete to authenticated using (user_id = (select auth.uid()));

-- Room requests, images and amenities are closed to the browser: only the functions above read them.
revoke all on public.room_listings, public.room_images, public.room_amenities, public.saved_rooms, public.room_requests
  from public, anon, authenticated;
grant select, delete on public.room_listings to authenticated;
grant select, delete, insert (user_id, room_id) on public.saved_rooms to authenticated;

revoke all on function private.open_rooms(uuid, uuid), private.can_talk(uuid, uuid), private.met_through_room(uuid, uuid),
  private.show_rooms(uuid, uuid[]), private.tell_about_rooms(uuid), private.give_key(uuid, uuid),
  private.settle_room_requests(), private.sample_room_requests(), private.is_tester(uuid),
  private.can_add_room_photo(text), private.can_see_room_photo(text), private.can_see_room(uuid)
  from public, anon, authenticated;
grant execute on function private.can_add_room_photo(text), private.can_see_room_photo(text), private.can_see_room(uuid)
  to authenticated;
revoke all on function public.find_rooms(text, integer, text, boolean, text[], text, integer, integer), public.room(uuid),
  public.my_rooms(), public.my_saved_rooms(), public.room_person(uuid),
  public.post_room(uuid, text, text, text, integer, integer, smallint[], text, smallint, text[], date, text[], text[]),
  public.set_room_open(uuid, boolean), public.ask_about_room(uuid, text), public.my_room_requests(),
  public.answer_room_request(uuid, uuid, boolean) from public, anon;
grant execute on function public.find_rooms(text, integer, text, boolean, text[], text, integer, integer), public.room(uuid),
  public.my_rooms(), public.my_saved_rooms(), public.room_person(uuid),
  public.post_room(uuid, text, text, text, integer, integer, smallint[], text, smallint, text[], date, text[], text[]),
  public.set_room_open(uuid, boolean), public.ask_about_room(uuid, text), public.my_room_requests(),
  public.answer_room_request(uuid, uuid, boolean) to authenticated;

-- To undo (deletes every room, request and saved room; empty the room-photos bucket in the dashboard first):
--   drop policy "read own room photos" on storage.objects; drop policy "see photos of open rooms" on storage.objects;
--   drop policy "add own room photos" on storage.objects; drop policy "delete own room photos" on storage.objects;
--   Run restart_samples, can_see_photo, report_person and delete_account from
--   20261226202410_saved_settings_safety.sql again, with "create or replace".
--   drop trigger settle_room_requests on public.matches;
--   drop function public.find_rooms, public.room, public.my_rooms, public.my_saved_rooms, public.room_person,
--     public.post_room, public.set_room_open, public.ask_about_room, public.my_room_requests, public.answer_room_request;
--   drop table public.room_requests, public.saved_rooms, public.room_amenities, public.room_images, public.room_listings;
--   drop function private.open_rooms, private.can_talk, private.met_through_room, private.show_rooms,
--     private.tell_about_rooms, private.give_key, private.settle_room_requests, private.sample_room_requests,
--     private.is_tester, private.can_add_room_photo, private.can_see_room_photo, private.can_see_room;
--   drop type public.room_card;
--   alter table private.scoring drop column rooms_a_person, drop column room_requests_a_day, drop column room_open_days;
