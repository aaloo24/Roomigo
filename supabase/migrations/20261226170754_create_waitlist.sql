-- Waitlist for the landing page.
-- Visitors can only add themselves, through join_waitlist(). Nobody can read, change or delete rows from the browser.

create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique
    check (email = lower(btrim(email)) and char_length(email) <= 254 and email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  city text not null
    check (city = btrim(city) and char_length(city) between 2 and 60),
  created_at timestamptz not null default now()
);

comment on table public.waitlist is 'Landing page signups. Written only by join_waitlist().';

-- Row level security with no policies: closed to the browser even if a grant is added by mistake.
alter table public.waitlist enable row level security;
revoke all on table public.waitlist from public, anon, authenticated;

-- Runs with the owner's rights because visitors have none on the table.
-- It returns nothing, and a repeated email looks the same as a new one, so it can't be used to test who has joined.
create function public.join_waitlist(p_email text, p_city text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.waitlist (email, city)
  values (lower(btrim(p_email)), btrim(p_city))
  on conflict (email) do nothing;
$$;

revoke all on function public.join_waitlist(text, text) from public;
grant execute on function public.join_waitlist(text, text) to anon, authenticated;

-- To undo:
--   drop function public.join_waitlist(text, text);
--   drop table public.waitlist;  -- deletes every signup
