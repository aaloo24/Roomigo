-- Sample people for testing the deck. They are made up, carry a "Sample" label in the app, and are shown only to
-- the accounts in private.testers. Nobody can sign in as them. Never list a real member as a tester.
-- Running this again does nothing for people who are already there. To take them out: remove.sql
begin;

create temporary table sample on commit drop as
select ('5a3b1e00-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid as id, s.*
from (values
  -- n, name, gender, born, occupation, college, job, bio, flat, areas, min, max, moves in (days), open to, sleep, food, smoking, drinking, clean, guests, languages
  (1, 'Rohit', 'man', 21, 'student', 'Jaypee Institute, Noida', null, 'Love to travel, good food and meaningful conversations!', 'need', '{Sector 62,Indirapuram}', 14000, 19000, 30, '{man,woman}', 'late', 'nonveg', 'no', 'sometimes', 'tidy', 'sometimes', '{Hindi,English}'),
  (2, 'Kabir', 'man', 24, 'professional', null, 'Software Engineer', 'Quiet on weekdays, football on Sundays. I make very good chai.', 'need', '{Sector 62,Sector 50 to 52}', 15000, 20000, 25, '{man}', 'early', 'veg', 'no', 'no', 'tidy', 'rarely', '{Hindi,English,Punjabi}'),
  (3, 'Arjun', 'man', 22, 'student', 'Amity University', null, 'Final year. Guitar in the evenings, always with headphones.', 'need', '{Sector 125 to 137}', 10000, 16000, 20, '{man}', 'late', 'egg', 'no', 'no', 'relaxed', 'sometimes', '{Hindi,English}'),
  (4, 'Sameer', 'man', 27, 'professional', null, 'Data Analyst', 'I cook on weekends and will share if you wash up.', 'either', '{Indirapuram,Vaishali}', 16000, 24000, 40, '{man,woman,other}', 'flexible', 'nonveg', 'outside', 'sometimes', 'tidy', 'sometimes', '{Hindi,English,Urdu}'),
  (5, 'Dev', 'man', 20, 'student', 'Hindu College', null, 'New to Delhi and looking for people who like long walks and old bookshops.', 'need', '{North Campus,Kamla Nagar}', 8000, 13000, 15, '{man}', 'early', 'veg', 'no', 'no', 'spotless', 'rarely', '{Hindi,English}'),
  (6, 'Imran', 'man', 25, 'professional', null, 'Product Designer', 'Plants, film cameras and a tidy kitchen.', 'need', '{Sector 15 to 18,Mayur Vihar}', 18000, 26000, 45, '{man,woman}', 'flexible', 'nonveg', 'no', 'no', 'spotless', 'sometimes', '{Hindi,English,Urdu}'),
  (7, 'Pranav', 'man', 23, 'professional', null, 'Consultant', 'Travelling half the month, so the flat is often all yours.', 'need', '{Cyber City,DLF Phase 1 to 5}', 20000, 32000, 35, '{man,woman}', 'early', 'veg', 'no', 'sometimes', 'spotless', 'rarely', '{English,Marathi,Hindi}'),
  (8, 'Harsh', 'man', 21, 'student', 'IIIT Delhi', null, 'Coding till late, gym before noon. Easy to live with.', 'need', '{Kalkaji,Lajpat Nagar}', 12000, 17000, 28, '{man}', 'late', 'nonveg', 'no', 'yes', 'relaxed', 'often', '{Hindi,English,Haryanvi}'),
  (9, 'Nikhil', 'man', 26, 'professional', null, 'Chartered Accountant', 'Early riser who keeps the bills in a spreadsheet, so nobody argues.', 'either', '{Sector 62,Vaishali}', 15000, 18000, 50, '{man}', 'early', 'jain', 'no', 'no', 'spotless', 'rarely', '{Hindi,English,Gujarati}'),
  (10, 'Tenzin', 'man', 24, 'professional', null, 'Chef', 'Late shifts, great leftovers.', 'need', '{Green Park,Hauz Khas}', 14000, 20000, 18, '{man,woman,other}', 'late', 'nonveg', 'yes', 'yes', 'tidy', 'often', '{English,Hindi,Nepali}'),
  (11, 'Aditya', 'man', 22, 'student', 'Sharda University', null, 'Cricket, chess and too many mugs.', 'need', '{Knowledge Park,Pari Chowk}', 7000, 11000, 22, '{man}', 'flexible', 'egg', 'outside', 'no', 'relaxed', 'sometimes', '{Hindi,English,Bhojpuri}'),
  (12, 'Joel', 'man', 25, 'professional', null, 'Video Editor', null, 'need', '{Sector 76 to 78,Sector 50 to 52}', 13000, 18000, 33, '{man,woman}', 'late', 'nonveg', 'no', 'sometimes', 'tidy', 'sometimes', '{English,Malayalam,Hindi}'),
  (13, 'Yash', 'man', 19, 'student', 'Bennett University', null, 'First time away from home. Learning to cook, slowly.', 'need', '{Greater Noida West,Sector 76 to 78}', 9000, 15000, 38, '{man}', 'flexible', 'veg', 'no', 'no', 'tidy', 'sometimes', '{Hindi,English}'),
  (14, 'Vikram', 'man', 29, 'professional', null, 'Operations Manager', 'Looking for a calm home after busy days.', 'need', '{Sector 62,Sector 15 to 18}', 17000, 25000, 42, '{man,woman}', 'early', 'nonveg', 'no', 'sometimes', 'spotless', 'rarely', '{Hindi,English,Punjabi}'),
  (15, 'Shweta', 'woman', 21, 'professional', null, 'Software Engineer', 'Love to travel, good food and great conversations!', 'need', '{Sector 62,Sector 50 to 52}', 18000, 20000, 30, '{woman,man}', 'late', 'veg', 'no', 'no', 'tidy', 'sometimes', '{Hindi,English}'),
  (16, 'Meera', 'woman', 23, 'professional', null, 'Content Writer', 'Works from home with one very loud kettle.', 'have', '{Saket}', 15000, 20000, 25, '{woman}', 'flexible', 'veg', 'no', 'sometimes', 'tidy', 'rarely', '{English,Hindi,Tamil}'),
  (17, 'Ananya', 'woman', 20, 'student', 'Miranda House', null, 'Theatre society, filter coffee and early classes.', 'need', '{North Campus,GTB Nagar}', 9000, 14000, 20, '{woman}', 'early', 'egg', 'no', 'no', 'tidy', 'sometimes', '{Hindi,English,Bengali}'),
  (18, 'Farah', 'woman', 26, 'professional', null, 'Architect', 'I will redesign the living room. You have been warned.', 'either', '{Hauz Khas,Green Park}', 20000, 30000, 45, '{woman,other}', 'late', 'nonveg', 'outside', 'sometimes', 'spotless', 'sometimes', '{English,Hindi,Urdu}'),
  (19, 'Ishita', 'woman', 22, 'student', 'Amity University', null, 'Runner, reader, terrible singer.', 'need', '{Sector 125 to 137,Sector 62}', 12000, 18000, 32, '{woman,man}', 'early', 'veg', 'no', 'no', 'spotless', 'rarely', '{Hindi,English}'),
  (20, 'Riya', 'woman', 24, 'professional', null, 'Marketing Manager', 'Friends over on Fridays, quiet the rest of the week.', 'have', '{Indirapuram}', 14000, 19000, 28, '{woman}', 'flexible', 'nonveg', 'no', 'sometimes', 'tidy', 'often', '{Hindi,English}')
) as s (n, first_name, gender, years, occupation, college, job_title, bio, flat_status, areas, budget_min, budget_max,
        in_days, open_to, sleep, food, smoking, drinking, cleanliness, guests, languages);

-- No password and no working address, so these accounts can't be opened.
insert into auth.users (id, instance_id, aud, role, email, created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
    confirmation_token, recovery_token, email_change, email_change_token_new)
select id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  'sample-' || n || '@example.invalid', now(), now(), '{"sample": true}', '{}', '', '', '', ''
from sample on conflict (id) do nothing;

insert into public.profiles (id, first_name, gender, occupation, college, job_title, bio, is_demo, completed_at)
select id, first_name, gender, occupation, college, job_title, bio, true, now() from sample on conflict (id) do nothing;

insert into public.profile_private (id, date_of_birth)
select id, current_date - make_interval(years => years, days => 40 + n) from sample on conflict (id) do nothing;

insert into public.lifestyle (id, sleep, food, smoking, drinking, cleanliness, guests, languages)
select id, sleep, food, smoking, drinking, cleanliness, guests, languages::text[] from sample on conflict (id) do nothing;

insert into public.preferences (id, flat_status, city, area_ids, budget_min, budget_max, move_in, open_to)
select id, flat_status, 'Delhi NCR',
  (select array_agg(l.id order by l.id) from public.localities l where l.city = 'Delhi NCR' and l.name = any (areas::text[])),
  budget_min, budget_max, current_date + in_days, open_to::text[]
from sample on conflict (id) do nothing;

-- Some of them have the college or work badge. The addresses can't exist.
insert into public.verifications (user_id, email, domain, kind)
select s.id, 'sample-' || s.n || '@' || b.domain, b.domain, b.kind
from sample s join (values
  ('Rohit', 'college.example', 'college'), ('Kabir', 'company.example', 'work'), ('Dev', 'college.example', 'college'),
  ('Pranav', 'company.example', 'work'), ('Shweta', 'company.example', 'work'), ('Ananya', 'college.example', 'college')
) as b (first_name, domain, kind) using (first_name)
on conflict do nothing;

commit;

-- Then choose who sees them. Put in the address the tester signs in with:
--   insert into private.testers (user_id) select id from auth.users where email = 'tester@example.com';
-- And let some of them send the testers a key: keys.sql
