-- Discovering roommates (build step 3): who may see whom, compatibility scores, filters and swipes.
-- The browser never reads another person's rows. It calls discover() and swipe(), and they decide.

-- Not reachable through the API.
create schema private;
grant usage on schema private to authenticated;

-- Scoring weights and limits. The highest version is used. To change them, add a row in a new migration.
create table private.scoring (
  version smallint primary key,
  lifestyle smallint not null,
  budget smallint not null,
  location smallint not null,
  food smallint not null,
  occupation smallint not null,
  max_days_apart smallint not null, -- between two move-in dates
  swipes_a_day smallint not null,
  super_a_day smallint not null,
  skipped_return_days smallint not null,
  constraint adds_up_to_100 check (lifestyle + budget + location + food + occupation = 100)
);
insert into private.scoring values (1, 35, 25, 20, 15, 5, 60, 200, 1, 30);

-- Sample people exist only for testing. They are shown only to the accounts listed in private.testers.
alter table public.profiles add column is_demo boolean not null default false;
create table private.testers (user_id uuid primary key references auth.users (id) on delete cascade);

create index profiles_photo_path_idx on public.profiles (photo_path);
create index preferences_city_idx on public.preferences (city);

-- One row for each person and the person they decided about.
create table public.swipes (
  swiper_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null references public.profiles (id) on delete cascade,
  action text not null check (action in ('pass', 'key', 'super')),
  note text check (note = btrim(note) and char_length(note) between 1 and 140),
  created_at timestamptz not null default now(),
  primary key (swiper_id, target_id),
  constraint not_yourself check (swiper_id <> target_id),
  constraint only_super_has_a_note check (note is null or action = 'super')
);
create index swipes_target_id_idx on public.swipes (target_id, swiper_id);
create index swipes_by_day_idx on public.swipes (swiper_id, created_at);

-- Who someone wants to see. These narrow their own deck only, and nobody is told about them.
create table public.filters (
  id uuid primary key references public.profiles (id) on delete cascade,
  occupation text check (occupation in ('student', 'professional')),
  flat text check (flat in ('have', 'need')),
  no_smoking boolean not null default false,
  no_drinking boolean not null default false,
  veg_only boolean not null default false,
  nearby_only boolean not null default false,
  age_min smallint not null default 18 check (age_min >= 18),
  age_max smallint not null default 99 check (age_max <= 99),
  updated_at timestamptz not null default now(),
  constraint ages_in_order check (age_min <= age_max)
);
create trigger touch before update on public.filters for each row execute function public.touch_updated_at();

alter table private.scoring enable row level security;
alter table private.testers enable row level security;
alter table public.swipes enable row level security;
alter table public.filters enable row level security;

-- Only your own decisions. Nobody can look up who skipped them or sent them a key.
create policy "read own" on public.swipes for select to authenticated using (swiper_id = (select auth.uid()));
create policy "read own" on public.filters for select to authenticated using (id = (select auth.uid()));
create policy "add own" on public.filters for insert to authenticated with check (id = (select auth.uid()));
create policy "change own" on public.filters for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

revoke all on public.swipes, public.filters from public, anon, authenticated;
grant select on public.swipes, public.filters to authenticated;
grant insert (id, occupation, flat, no_smoking, no_drinking, veg_only, nearby_only, age_min, age_max),
      update (id, occupation, flat, no_smoking, no_drinking, veg_only, nearby_only, age_min, age_max)
  on public.filters to authenticated;

-- The people someone may meet: the rules nobody can switch off, checked in both directions.
create function private.can_meet(p_me uuid, p_other uuid default null) returns setof uuid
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
    and (not them.is_demo or exists (select 1 from private.testers t where t.user_id = p_me))
$$;

-- 1 for the same answer, 0 for opposite ends of the scale.
create function private.closeness(p_a text, p_b text, p_scale text[]) returns numeric
language sql immutable set search_path = '' as $$
  select 1 - abs(array_position(p_scale, p_a) - array_position(p_scale, p_b))::numeric / (cardinality(p_scale) - 1)
$$;

-- 1 for the same food, 0.5 for kitchens that can work together, 0 for a clash.
create function private.food_fit(p_a text, p_b text) returns numeric
language sql immutable set search_path = '' as $$
  select case
    when p_a = p_b then 1
    when 'nonveg' in (p_a, p_b) then case when 'egg' in (p_a, p_b) then 0.5 else 0 end
    when 'egg' in (p_a, p_b) and 'jain' in (p_a, p_b) then 0
    else 0.5
  end
$$;

-- The shared part of two budgets, compared with the narrower one.
create function private.budget_fit(p_min_a integer, p_max_a integer, p_min_b integer, p_max_b integer) returns numeric
language sql immutable set search_path = '' as $$
  select case
    when least(p_max_a, p_max_b) < greatest(p_min_a, p_min_b) then 0
    when least(p_max_a - p_min_a, p_max_b - p_min_b) = 0 then 1
    else (least(p_max_a, p_max_b) - greatest(p_min_a, p_min_b))::numeric / least(p_max_a - p_min_a, p_max_b - p_min_b)
  end
$$;

-- The next people for the signed-in person, best match first. Someone who sent them a super key comes before that.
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
  sent_super boolean,
  super_note text
)
language sql stable security definer set search_path = '' as $$
  with scoring as (select * from private.scoring order by version desc limit 1),
  people as (
    select
      p, l, s,
      extract(year from age((now() at time zone 'Asia/Kolkata')::date, d.date_of_birth))::integer as years,
      got.target_id is not null as got_super,
      got.note,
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
    left join public.filters f on f.id = me.id
    cross join scoring
    cross join lateral private.can_meet(me.id) as meet (id)
    join public.profiles p on p.id = meet.id
    join public.profile_private d on d.id = p.id
    join public.lifestyle l on l.id = p.id
    join public.preferences s on s.id = p.id
    left join public.swipes mine on mine.swiper_id = me.id and mine.target_id = p.id
    left join public.swipes got on got.swiper_id = p.id and got.target_id = me.id and got.action = 'super'
    where me.id = (select auth.uid())
      -- Nobody comes twice, except someone skipped a while ago who has changed their profile since.
      and (mine.target_id is null or (
        mine.action = 'pass'
        and mine.created_at < now() - make_interval(days => scoring.skipped_return_days)
        and greatest(p.updated_at, l.updated_at, s.updated_at) > mine.created_at))
      and (f.occupation is null or p.occupation = f.occupation)
      and (f.flat is null or (s.flat_status = 'have') = (f.flat = 'have'))
      and (f.no_smoking is not true or l.smoking = 'no')
      and (f.no_drinking is not true or l.drinking = 'no')
      and (f.veg_only is not true or l.food in ('veg', 'jain', 'vegan'))
  )
  select
    (p).id, (p).first_name, years, (p).gender, (p).occupation, (p).college, (p).company, (p).job_title, (p).bio,
    (p).photo_path, (p).is_demo,
    (s).flat_status, (s).area_ids, (s).budget_min, (s).budget_max, (s).move_in,
    (l).sleep, (l).food, (l).smoking, (l).drinking, (l).cleanliness, (l).guests, (l).languages,
    round(lifestyle_fit * scoring.lifestyle + budget_fit * scoring.budget + location_fit * scoring.location
      + food_fit * scoring.food + occupation_fit * scoring.occupation)::integer as total,
    round(lifestyle_fit * 100)::integer, round(budget_fit * 100)::integer, round(location_fit * 100)::integer,
    round(food_fit * 100)::integer, round(occupation_fit * 100)::integer,
    got_super, note
  from people
  cross join scoring
  left join public.filters f on f.id = (select auth.uid())
  where (f.nearby_only is not true or location_fit >= 0.7)
    and (f.id is null or years between f.age_min and f.age_max)
  order by got_super desc, total desc, (p).id
  limit least(greatest(p_limit, 1), 50)
$$;

-- Saves one decision. Answers: 'saved', 'already' (decided before), 'unavailable' (can't meet any more),
-- 'super_used' (no super key left today) or 'limit' (too many swipes today).
create function public.swipe(p_target uuid, p_action text, p_note text default null) returns text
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
  return 'saved';
end $$;

-- For testers: how many sample people they have decided about, and a way to see them again.
create function public.count_sample_swipes() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.swipes s join public.profiles p on p.id = s.target_id
  where s.swiper_id = (select auth.uid()) and p.is_demo
$$;
create function public.restart_samples() returns void
language sql security definer set search_path = '' as $$
  delete from public.swipes s using public.profiles p
  where s.swiper_id = (select auth.uid()) and p.id = s.target_id and p.is_demo
$$;

-- The current photo of anyone you may meet. Runs with its owner's rights, because profiles are closed to others.
create function private.can_see_photo(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.photo_path = p_name and exists (select 1 from private.can_meet((select auth.uid()), p.id)))
$$;
create policy "see photos of people you can meet" on storage.objects for select to authenticated
  using (bucket_id = 'profile-photos' and private.can_see_photo(name));

revoke all on all tables in schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.can_see_photo(text) to authenticated;
revoke all on function public.discover(integer), public.swipe(uuid, text, text), public.count_sample_swipes(),
  public.restart_samples() from public, anon;
grant execute on function public.discover(integer), public.swipe(uuid, text, text), public.count_sample_swipes(),
  public.restart_samples() to authenticated;

-- To undo (deletes every swipe and filter; remove the sample people first with supabase/demo/remove.sql):
--   drop policy "see photos of people you can meet" on storage.objects;
--   drop function public.discover(integer), public.swipe(uuid, text, text), public.count_sample_swipes(), public.restart_samples();
--   drop table public.swipes, public.filters;
--   drop schema private cascade;
--   drop index public.profiles_photo_path_idx, public.preferences_city_idx;
--   alter table public.profiles drop column is_demo;
