-- Founder dashboard (stage 1.5): which days people opened the app, the numbers behind /admin/analytics, and its alerts.
-- Everything is counted from our own tables, so it needs no outside service. Only accounts in private.admins get answers.

-- One row for each person and day in India. Needed for daily users and for who comes back. Says nothing about what
-- someone did or when in the day. Starts with the first profile step, where people confirm that they are 18 and agree.
-- Forgotten after 180 days, as the privacy page promises.
create table private.activity (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  primary key (user_id, day)
);
create index activity_day_idx on private.activity (day);
alter table private.activity enable row level security;

-- What is known from before this table existed.
insert into private.activity (user_id, day)
select user_id, (at at time zone 'Asia/Kolkata')::date from (
  select id, created_at from auth.users where last_sign_in_at is not null
  union all select swiper_id, created_at from public.swipes
  union all select sender_id, created_at from public.messages
) known (user_id, at)
where user_id in (select id from public.profiles)
on conflict do nothing;

create function public.mark_active() returns void
language sql security definer set search_path = '' as $$
  insert into private.activity (user_id, day)
  select id, (now() at time zone 'Asia/Kolkata')::date from public.profiles where id = auth.uid()
  on conflict do nothing
$$;

select cron.schedule('forget-activity', '0 22 * * *', -- 3:30 in India
  $$delete from private.activity where day < (now() at time zone 'Asia/Kolkata')::date - 180$$);

-- When to warn. "few" is the smallest group a rate is judged on, so that two people can't set off an alert.
create table private.alert_rules (
  metric text primary key check (metric in ('onboarding', 'match', 'chat')),
  lowest smallint not null check (lowest between 0 and 100),
  few integer not null check (few between 1 and 100000)
);
insert into private.alert_rules (metric, lowest, few) values ('onboarding', 50, 20), ('match', 10, 20), ('chat', 20, 20);
alter table private.alert_rules enable row level security;

-- Everyone who has signed in at least once. Sample people have never signed in and are counted only when asked for.
create view private.members as
select u.id, (u.created_at at time zone 'Asia/Kolkata')::date as joined, p.completed_at, p.occupation, s.city,
  coalesce(p.is_demo, false) as is_demo
from auth.users u
left join public.profiles p on p.id = u.id
left join public.preferences s on s.id = u.id
where u.last_sign_in_at is not null or p.is_demo;

-- Counts for everyone, for students and professionals, and for each city, over the last p_days days including today.
-- They are counts and not percentages, so whoever reads them can see how large each group is.
create function private.group_counts(p_days integer, p_samples boolean) returns table (
  kind text,
  name text,
  joined bigint, finished bigint, swiped bigint, matched bigint, chatted bigint, -- of those who joined in the period
  new_profiles bigint, new_profiles_swiped bigint,                              -- profiles finished in the period
  senders bigint, senders_matched bigint,                                       -- people who sent a key in the period
  matches bigint, matches_chatted bigint, messages bigint,                      -- matches made in the period
  d1_joined bigint, d1_back bigint, d7_joined bigint, d7_back bigint, d30_joined bigint, d30_back bigint,
  hours_to_match double precision, hours_to_chat double precision               -- medians, for firsts in the period
)
language sql stable security definer set search_path = '' as $$
  with period as (
    select day as today, day - p_days + 1 as first_day, (day - p_days + 1)::timestamp at time zone 'Asia/Kolkata' as since
    from (select (now() at time zone 'Asia/Kolkata')::date as day) now_there
  ),
  people as materialized (select * from private.members where p_samples or not is_demo),
  choices as (
    select s.swiper_id as id, bool_or(s.action <> 'pass' and s.created_at >= period.since) as sent_key
    from public.swipes s
    join people a on a.id = s.swiper_id join people b on b.id = s.target_id
    cross join period
    group by 1
  ),
  pairs as materialized (
    select m.id, m.user_a, m.user_b, m.created_at, m.created_at >= period.since as is_new, talk.first_at, talk.written
    from public.matches m
    join people a on a.id = m.user_a join people b on b.id = m.user_b
    cross join period
    left join (select match_id, min(created_at) as first_at, count(*) as written from public.messages group by 1) talk
      on talk.match_id = m.id
  ),
  sides as materialized (select user_a as person, p.* from pairs p union all select user_b, p.* from pairs p),
  firsts as (
    select person, min(created_at) as first_match, min(first_at) as first_chat, bool_or(is_new) as matched_now
    from sides group by 1
  ),
  facts as materialized (
    select people.*,
      people.joined >= period.first_day as is_new,
      choices.id is not null as has_swiped,
      coalesce(choices.sent_key, false) as sent_key,
      firsts.first_match, firsts.first_chat, coalesce(firsts.matched_now, false) as matched_now,
      period.since
    from people
    cross join period
    left join choices on choices.id = people.id
    left join firsts on firsts.person = people.id
  ),
  -- Who was here again exactly 1, 7 or 30 days after joining. Each group is as many joining days long as the period, and
  -- ends early enough that the day in question is over for everyone in it.
  returns as (
    select f.id, wait.days,
      exists (select 1 from private.activity a where a.user_id = f.id and a.day = f.joined + wait.days) as is_back
    from facts f cross join period cross join (values (1), (7), (30)) wait (days)
    where f.joined between period.first_day - wait.days - 1 and period.today - wait.days - 1
  ),
  groups as materialized (
    select 'all' as kind, 'Everyone' as name, id from people
    union all select 'work', occupation, id from people where occupation is not null
    union all select 'city', city, id from people where city is not null
  ),
  by_person as (
    select g.kind, g.name,
      count(*) filter (where f.is_new) as joined,
      count(*) filter (where f.is_new and f.completed_at is not null) as finished,
      count(*) filter (where f.is_new and f.completed_at is not null and f.has_swiped) as swiped,
      count(*) filter (where f.is_new and f.completed_at is not null and f.has_swiped and f.first_match is not null) as matched,
      count(*) filter (where f.is_new and f.completed_at is not null and f.has_swiped and f.first_chat is not null) as chatted,
      count(*) filter (where f.completed_at >= f.since) as new_profiles,
      count(*) filter (where f.completed_at >= f.since and f.has_swiped) as new_profiles_swiped,
      count(*) filter (where f.sent_key) as senders,
      count(*) filter (where f.sent_key and f.matched_now) as senders_matched,
      percentile_cont(0.5) within group (order by extract(epoch from f.first_match - f.completed_at) / 3600)
        filter (where f.first_match >= f.since) as hours_to_match,
      percentile_cont(0.5) within group (order by extract(epoch from f.first_chat - f.completed_at) / 3600)
        filter (where f.first_chat >= f.since) as hours_to_chat
    from groups g join facts f on f.id = g.id
    group by 1, 2
  ),
  -- A match between two students is one match for students.
  by_match as (
    select kind, name, count(*) as matches, count(first_at) as matches_chatted, coalesce(sum(written), 0)::bigint as messages
    from (select distinct g.kind, g.name, s.id, s.first_at, s.written
      from groups g join sides s on s.person = g.id where s.is_new) once
    group by 1, 2
  ),
  by_return as (
    select g.kind, g.name,
      count(*) filter (where r.days = 1) as d1_joined, count(*) filter (where r.days = 1 and r.is_back) as d1_back,
      count(*) filter (where r.days = 7) as d7_joined, count(*) filter (where r.days = 7 and r.is_back) as d7_back,
      count(*) filter (where r.days = 30) as d30_joined, count(*) filter (where r.days = 30 and r.is_back) as d30_back
    from groups g join returns r on r.id = g.id
    group by 1, 2
  )
  select kind, name, p.joined, p.finished, p.swiped, p.matched, p.chatted, p.new_profiles, p.new_profiles_swiped,
    p.senders, p.senders_matched,
    coalesce(m.matches, 0), coalesce(m.matches_chatted, 0), coalesce(m.messages, 0),
    coalesce(r.d1_joined, 0), coalesce(r.d1_back, 0), coalesce(r.d7_joined, 0), coalesce(r.d7_back, 0),
    coalesce(r.d30_joined, 0), coalesce(r.d30_back, 0),
    p.hours_to_match, p.hours_to_chat
  from by_person p left join by_match m using (kind, name) left join by_return r using (kind, name)
$$;

-- Everything on the founder dashboard, in one answer.
create function public.founder_stats(p_days integer default 30, p_samples boolean default false) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  days integer := least(greatest(coalesce(p_days, 30), 1), 90);
  samples boolean := coalesce(p_samples, false);
  today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if not private.is_admin() then
    raise exception 'Only for admins' using errcode = '42501';
  end if;
  return (
    with people as materialized (select * from private.members where samples or not is_demo),
    calendar as (select today - back as day from generate_series(0, days - 1) back),
    active as materialized (
      select a.user_id, a.day from private.activity a join people on people.id = a.user_id where a.day > today - days - 6
    ),
    daily as (select day, count(*) as total from active group by 1),
    weekly as (
      select c.day, count(distinct a.user_id) as total
      from calendar c join active a on a.day between c.day - 6 and c.day group by 1
    ),
    profiles as (
      select (completed_at at time zone 'Asia/Kolkata')::date as day, count(*) as total
      from people where completed_at is not null group by 1
    ),
    swipes as (
      select (s.created_at at time zone 'Asia/Kolkata')::date as day, count(*) as total
      from public.swipes s join people a on a.id = s.swiper_id join people b on b.id = s.target_id group by 1
    ),
    pairs as materialized (
      select m.id, (m.created_at at time zone 'Asia/Kolkata')::date as day
      from public.matches m join people a on a.id = m.user_a join people b on b.id = m.user_b
    ),
    matches as (select day, count(*) as total from pairs group by 1),
    messages as (
      select (t.created_at at time zone 'Asia/Kolkata')::date as day, count(*) as total
      from public.messages t join pairs on pairs.id = t.match_id group by 1
    )
    select jsonb_build_object(
      'today', today,
      'days', days,
      'cards', jsonb_build_object(
        'users', (select count(*) from people),
        'new_users', (select count(*) from people where joined > today - days),
        'new_users_before', (select count(*) from people where joined > today - 2 * days and joined <= today - days),
        'profiles', (select count(*) from people where completed_at is not null),
        'new_profiles', (select coalesce(sum(total), 0) from profiles where day > today - days),
        'swipes', (select coalesce(sum(total), 0) from swipes where day = today),
        'swipes_before', (select coalesce(sum(total), 0) from swipes where day = today - 1),
        'matches', (select coalesce(sum(total), 0) from matches where day = today),
        'matches_before', (select coalesce(sum(total), 0) from matches where day = today - 1),
        'messages', (select coalesce(sum(total), 0) from messages where day = today),
        'messages_before', (select coalesce(sum(total), 0) from messages where day = today - 1)),
      'series', (select jsonb_agg(jsonb_build_object(
          'day', c.day,
          'daily', coalesce(daily.total, 0),
          'weekly', coalesce(weekly.total, 0),
          'profiles', (select coalesce(sum(p.total), 0) from profiles p where p.day <= c.day),
          'matches', coalesce(matches.total, 0),
          'messages', coalesce(messages.total, 0)) order by c.day)
        from calendar c left join daily using (day) left join weekly using (day)
        left join matches using (day) left join messages using (day)),
      'groups', (select coalesce(jsonb_agg(to_jsonb(g) order by g.kind, g.joined desc, g.name), '[]')
        from private.group_counts(days, samples) g),
      -- Alerts always look at the last 30 days, whatever period is on the screen.
      'alerts', (select jsonb_agg(jsonb_build_object('metric', r.metric, 'lowest', r.lowest, 'few', r.few,
            'part', case r.metric when 'onboarding' then g.finished when 'match' then g.senders_matched else g.matches_chatted end,
            'whole', case r.metric when 'onboarding' then g.joined when 'match' then g.senders else g.matches end)
          order by array_position(array['onboarding', 'match', 'chat'], r.metric))
        from private.alert_rules r
        left join private.group_counts(30, samples) g on g.kind = 'all'))
  );
end $$;

create function public.set_alert_rule(p_metric text, p_lowest integer, p_few integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Only for admins' using errcode = '42501';
  end if;
  update private.alert_rules set lowest = p_lowest, few = p_few where metric = p_metric;
  if not found then
    raise exception 'Unknown metric' using errcode = '22023';
  end if;
end $$;

revoke all on private.activity, private.alert_rules, private.members from public, anon, authenticated;
revoke all on function private.group_counts(integer, boolean) from public, anon, authenticated;
revoke all on function public.mark_active(), public.founder_stats(integer, boolean),
  public.set_alert_rule(text, integer, integer) from public, anon;
grant execute on function public.mark_active(), public.founder_stats(integer, boolean),
  public.set_alert_rule(text, integer, integer) to authenticated;

-- To undo (forgets who was active when):
--   select cron.unschedule('forget-activity');
--   drop function public.founder_stats(integer, boolean), public.set_alert_rule(text, integer, integer),
--     public.mark_active(), private.group_counts(integer, boolean);
--   drop view private.members; drop table private.activity, private.alert_rules;
