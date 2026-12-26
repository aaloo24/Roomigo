-- Sign-in and profiles (build step 2).
-- Everyone can reach only their own rows. Nobody can see another person's profile yet: that comes with discovery,
-- through a function that decides who may see whom.

-- Areas people can choose. "zone" groups areas that are close to each other.
create table public.localities (
  id smallint generated always as identity primary key,
  city text not null,
  zone text not null,
  name text not null,
  unique (city, name)
);

-- What other people will be able to see.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  first_name text not null check (first_name = btrim(first_name) and char_length(first_name) between 1 and 40),
  gender text not null check (gender in ('woman', 'man', 'other')),
  occupation text check (occupation in ('student', 'professional')),
  college text check (college = btrim(college) and char_length(college) between 2 and 100),
  company text check (company = btrim(company) and char_length(company) between 2 and 100),
  job_title text check (job_title = btrim(job_title) and char_length(job_title) between 2 and 80),
  bio text check (bio = btrim(bio) and char_length(bio) between 1 and 300),
  photo_path text check (photo_path in (id::text || '/1.jpg', id::text || '/2.jpg')),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_has_college check (occupation is distinct from 'student' or college is not null),
  constraint professional_has_job check (occupation is distinct from 'professional' or job_title is not null),
  constraint complete_has_occupation check (completed_at is null or occupation is not null)
);

-- Never shown to anyone else. The age other people see is worked out from the date of birth.
create table public.profile_private (
  id uuid primary key references auth.users (id) on delete cascade,
  last_name text check (last_name = btrim(last_name) and char_length(last_name) between 1 and 60),
  date_of_birth date not null check (date_of_birth > '1920-01-01'),
  updated_at timestamptz not null default now(),
  constraint adult check (date_of_birth <= ((now() at time zone 'Asia/Kolkata')::date - interval '18 years'))
);

create table public.lifestyle (
  id uuid primary key references public.profiles (id) on delete cascade,
  sleep text not null check (sleep in ('early', 'late', 'flexible')),
  food text not null check (food in ('veg', 'egg', 'nonveg', 'vegan', 'jain')),
  smoking text not null check (smoking in ('no', 'outside', 'yes')),
  drinking text not null check (drinking in ('no', 'sometimes', 'yes')),
  cleanliness text not null check (cleanliness in ('spotless', 'tidy', 'relaxed')),
  guests text not null check (guests in ('rarely', 'sometimes', 'often')),
  languages text[] not null check (cardinality(languages) between 1 and 8 and char_length(array_to_string(languages, ',')) <= 200),
  updated_at timestamptz not null default now()
);

create table public.preferences (
  id uuid primary key references public.profiles (id) on delete cascade,
  flat_status text not null check (flat_status in ('have', 'need', 'either')),
  city text not null,
  area_ids smallint[] not null check (cardinality(area_ids) between 1 and 5),
  budget_min integer not null check (budget_min >= 1000),
  budget_max integer not null check (budget_max <= 200000),
  move_in date not null,
  open_to text[] not null check (cardinality(open_to) between 1 and 3 and open_to <@ array['woman', 'man', 'other']),
  updated_at timestamptz not null default now(),
  constraint budget_in_order check (budget_min <= budget_max),
  constraint a_flat_is_in_one_area check (flat_status <> 'have' or cardinality(area_ids) = 1)
);

-- What each person agreed to, and when. Rows are added and never changed.
create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  document text not null check (document = 'privacy'),
  version text not null check (char_length(version) between 1 and 20),
  agreed_at timestamptz not null default now()
);
create index consents_user_id_idx on public.consents (user_id);

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger touch before update on public.profile_private for each row execute function public.touch_updated_at();
create trigger touch before update on public.lifestyle for each row execute function public.touch_updated_at();
create trigger touch before update on public.preferences for each row execute function public.touch_updated_at();

-- An array can't have a foreign key, so check that every area exists, is in the chosen city and is listed once.
create function public.check_areas() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.localities l where l.city = new.city and l.id = any (new.area_ids))
     <> cardinality(new.area_ids) then
    raise exception 'Unknown area for this city' using errcode = '23514';
  end if;
  return new;
end $$;

create trigger check_areas before insert or update on public.preferences
  for each row execute function public.check_areas();

-- Marks the signed-in person's profile as finished. The browser can't set completed_at itself.
create function public.complete_profile() returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if not exists (select 1 from public.profiles where id = me and occupation is not null)
     or not exists (select 1 from public.profile_private where id = me)
     or not exists (select 1 from public.lifestyle where id = me)
     or not exists (select 1 from public.preferences where id = me)
     or not exists (select 1 from public.consents where user_id = me and document = 'privacy') then
    raise exception 'The profile is not finished' using errcode = '23514';
  end if;
  update public.profiles set completed_at = coalesce(completed_at, now()) where id = me;
end $$;

-- Row level security: own rows only.
alter table public.localities enable row level security;
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.lifestyle enable row level security;
alter table public.preferences enable row level security;
alter table public.consents enable row level security;

create policy "signed-in people read areas" on public.localities for select to authenticated using (true);

create policy "read own" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "add own" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "change own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read own" on public.profile_private for select to authenticated using (id = (select auth.uid()));
create policy "add own" on public.profile_private for insert to authenticated with check (id = (select auth.uid()));
create policy "change own" on public.profile_private for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read own" on public.lifestyle for select to authenticated using (id = (select auth.uid()));
create policy "add own" on public.lifestyle for insert to authenticated with check (id = (select auth.uid()));
create policy "change own" on public.lifestyle for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read own" on public.preferences for select to authenticated using (id = (select auth.uid()));
create policy "add own" on public.preferences for insert to authenticated with check (id = (select auth.uid()));
create policy "change own" on public.preferences for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "read own" on public.consents for select to authenticated using (user_id = (select auth.uid()));
create policy "add own" on public.consents for insert to authenticated with check (user_id = (select auth.uid()));

-- Grants. Columns the server decides (completed_at, created_at, updated_at, agreed_at) are left out on purpose.
revoke all on public.localities, public.profiles, public.profile_private, public.lifestyle, public.preferences, public.consents
  from public, anon, authenticated;

grant select on public.localities, public.profiles, public.profile_private, public.lifestyle, public.preferences, public.consents
  to authenticated;

grant insert (id, first_name, gender, occupation, college, company, job_title, bio, photo_path),
      update (id, first_name, gender, occupation, college, company, job_title, bio, photo_path)
  on public.profiles to authenticated;
grant insert (id, last_name, date_of_birth), update (id, last_name, date_of_birth)
  on public.profile_private to authenticated;
grant insert (id, sleep, food, smoking, drinking, cleanliness, guests, languages),
      update (id, sleep, food, smoking, drinking, cleanliness, guests, languages)
  on public.lifestyle to authenticated;
grant insert (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to),
      update (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to)
  on public.preferences to authenticated;
grant insert (user_id, document, version) on public.consents to authenticated;

revoke all on function public.complete_profile() from public, anon;
grant execute on function public.complete_profile() to authenticated;
revoke all on function public.touch_updated_at() from public, anon, authenticated;
revoke all on function public.check_areas() from public, anon, authenticated;

-- Profile photos. The bucket is private, and each person has two fixed file names: the current photo and the one
-- replacing it. That also stops anyone from filling the storage.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', false, 1048576, array['image/jpeg']);

create policy "read own photo" on storage.objects for select to authenticated
  using (bucket_id = 'profile-photos'
    and name in ((select auth.uid())::text || '/1.jpg', (select auth.uid())::text || '/2.jpg'));
create policy "add own photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos'
    and name in ((select auth.uid())::text || '/1.jpg', (select auth.uid())::text || '/2.jpg'));
create policy "replace own photo" on storage.objects for update to authenticated
  using (bucket_id = 'profile-photos'
    and name in ((select auth.uid())::text || '/1.jpg', (select auth.uid())::text || '/2.jpg'))
  with check (bucket_id = 'profile-photos'
    and name in ((select auth.uid())::text || '/1.jpg', (select auth.uid())::text || '/2.jpg'));
create policy "delete own photo" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-photos'
    and name in ((select auth.uid())::text || '/1.jpg', (select auth.uid())::text || '/2.jpg'));

insert into public.localities (city, zone, name) values
  ('Delhi NCR', 'North Delhi', 'North Campus'),
  ('Delhi NCR', 'North Delhi', 'Kamla Nagar'),
  ('Delhi NCR', 'North Delhi', 'Mukherjee Nagar'),
  ('Delhi NCR', 'North Delhi', 'GTB Nagar'),
  ('Delhi NCR', 'North Delhi', 'Model Town'),
  ('Delhi NCR', 'North Delhi', 'Pitampura'),
  ('Delhi NCR', 'North Delhi', 'Rohini'),
  ('Delhi NCR', 'Central Delhi', 'Karol Bagh'),
  ('Delhi NCR', 'Central Delhi', 'Rajinder Nagar'),
  ('Delhi NCR', 'Central Delhi', 'Patel Nagar'),
  ('Delhi NCR', 'Central Delhi', 'Connaught Place'),
  ('Delhi NCR', 'South Delhi', 'Satya Niketan'),
  ('Delhi NCR', 'South Delhi', 'Munirka'),
  ('Delhi NCR', 'South Delhi', 'Hauz Khas'),
  ('Delhi NCR', 'South Delhi', 'Green Park'),
  ('Delhi NCR', 'South Delhi', 'Malviya Nagar'),
  ('Delhi NCR', 'South Delhi', 'Saket'),
  ('Delhi NCR', 'South Delhi', 'Lajpat Nagar'),
  ('Delhi NCR', 'South Delhi', 'Greater Kailash'),
  ('Delhi NCR', 'South Delhi', 'Kalkaji'),
  ('Delhi NCR', 'South Delhi', 'Vasant Kunj'),
  ('Delhi NCR', 'South Delhi', 'Chhatarpur'),
  ('Delhi NCR', 'West Delhi', 'Dwarka'),
  ('Delhi NCR', 'West Delhi', 'Janakpuri'),
  ('Delhi NCR', 'West Delhi', 'Rajouri Garden'),
  ('Delhi NCR', 'West Delhi', 'Uttam Nagar'),
  ('Delhi NCR', 'East Delhi', 'Laxmi Nagar'),
  ('Delhi NCR', 'East Delhi', 'Mayur Vihar'),
  ('Delhi NCR', 'East Delhi', 'Preet Vihar'),
  ('Delhi NCR', 'Gurugram', 'DLF Phase 1 to 5'),
  ('Delhi NCR', 'Gurugram', 'Cyber City'),
  ('Delhi NCR', 'Gurugram', 'MG Road'),
  ('Delhi NCR', 'Gurugram', 'Sohna Road'),
  ('Delhi NCR', 'Gurugram', 'Golf Course Road'),
  ('Delhi NCR', 'Gurugram', 'Sector 14 and Old Gurugram'),
  ('Delhi NCR', 'Noida', 'Sector 15 to 18'),
  ('Delhi NCR', 'Noida', 'Sector 50 to 52'),
  ('Delhi NCR', 'Noida', 'Sector 62'),
  ('Delhi NCR', 'Noida', 'Sector 76 to 78'),
  ('Delhi NCR', 'Noida', 'Sector 125 to 137'),
  ('Delhi NCR', 'Greater Noida', 'Knowledge Park'),
  ('Delhi NCR', 'Greater Noida', 'Pari Chowk'),
  ('Delhi NCR', 'Greater Noida', 'Greater Noida West'),
  ('Delhi NCR', 'Ghaziabad', 'Indirapuram'),
  ('Delhi NCR', 'Ghaziabad', 'Vaishali'),
  ('Delhi NCR', 'Ghaziabad', 'Raj Nagar Extension'),
  ('Delhi NCR', 'Faridabad', 'Faridabad Old and NIT'),
  ('Delhi NCR', 'Faridabad', 'Greater Faridabad');

-- To undo (deletes every profile; empty the profile-photos bucket in the dashboard first):
--   drop policy "read own photo" on storage.objects;   drop policy "add own photo" on storage.objects;
--   drop policy "replace own photo" on storage.objects; drop policy "delete own photo" on storage.objects;
--   drop function public.complete_profile();
--   drop table public.consents, public.preferences, public.lifestyle, public.profile_private, public.profiles, public.localities;
--   drop function public.check_areas(); drop function public.touch_updated_at();
