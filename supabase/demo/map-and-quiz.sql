-- Quiz answers and room pins of the sample people, for testing. Run after add.sql and rooms.sql. Running it again changes
-- nothing. Six people have no answers on purpose, to show that side too. remove.sql takes all of it out with the people.
insert into public.quiz_answers (id, wake, bed, home_days, noise, music, cooking, weekends, pets, bills)
select p.id, q.wake, q.bed, q.home_days, q.noise, q.music, q.cooking, q.weekends, q.pets, q.bills
from (values
  ('Rohit', 'middle', 'late', 'some', 'some', 'low', 'sometimes', 'out', 'fine', 'equal'),
  ('Kabir', 'early', 'middle', 'never', 'quiet', 'headphones', 'sometimes', 'mix', 'no', 'equal'),
  ('Arjun', 'late', 'late', 'some', 'some', 'headphones', 'own', 'mix', 'fine', 'equal'),
  ('Sameer', 'middle', 'middle', 'some', 'some', 'low', 'together', 'home', 'fine', 'equal'),
  ('Dev', 'early', 'early', 'some', 'quiet', 'headphones', 'sometimes', 'out', 'fine', 'equal'),
  ('Imran', 'middle', 'middle', 'most', 'quiet', 'low', 'together', 'home', 'have', 'usage'),
  ('Pranav', 'early', 'middle', 'never', 'quiet', 'headphones', 'own', 'mix', 'no', 'usage'),
  ('Nikhil', 'early', 'early', 'some', 'quiet', 'headphones', 'own', 'home', 'no', 'usage'),
  ('Tenzin', 'late', 'late', 'never', 'lively', 'loud', 'together', 'out', 'fine', 'equal'),
  ('Vikram', 'early', 'early', 'never', 'quiet', 'headphones', 'sometimes', 'home', 'no', 'equal'),
  ('Shweta', 'late', 'late', 'some', 'some', 'low', 'together', 'mix', 'fine', 'equal'),
  ('Meera', 'middle', 'middle', 'most', 'quiet', 'low', 'sometimes', 'home', 'have', 'equal'),
  ('Ishita', 'early', 'early', 'some', 'quiet', 'headphones', 'sometimes', 'mix', 'fine', 'equal'),
  ('Riya', 'middle', 'late', 'never', 'lively', 'loud', 'together', 'home', 'fine', 'equal')
) as q (first_name, wake, bed, home_days, noise, music, cooking, weekends, pets, bills)
join public.profiles p on p.is_demo and p.first_name = q.first_name
on conflict (id) do nothing;

update public.room_listings r set lat = v.lat, lng = v.lng
from (values
  ('5a3b1e00-0000-4000-9000-000000000001'::uuid, 28.641, 77.367),
  ('5a3b1e00-0000-4000-9000-000000000002', 28.623, 77.364),
  ('5a3b1e00-0000-4000-9000-000000000003', 28.635, 77.376),
  ('5a3b1e00-0000-4000-9000-000000000004', 28.524, 77.208)
) as v (id, lat, lng)
where r.id = v.id and r.lat is null;
