-- Rooms of the sample people, for testing. Run after add.sql. Like the people, only the accounts in private.testers see
-- them, and running this again changes nothing for rooms that are already there. remove.sql takes them out with the people.
begin;

create temporary table sample_room on commit drop as
select ('5a3b1e00-0000-4000-9000-' || lpad(n::text, 12, '0'))::uuid as id, s.*
from (values
  -- n, owner, kind, title, description, rent, deposit, areas, room, people, open to, in days, amenities, photos
  (1, 'Sameer', 'have', 'Bright room five minutes from the metro', 'Third floor with a lift. I cook on weekends and there is always chai. The landlord lives elsewhere and is relaxed about guests.', 14000, 28000, '{Indirapuram}', 'private', 3, '{man,woman,other}', 12, '{wifi,furnished,ac,washing,fridge,kitchen,geyser,lift}', '{bed-loft,living-brick,kitchen-white}'),
  (2, 'Nikhil', 'have', 'Calm 2 BHK near the IT parks', 'I work from home twice a week. There is a big table in the living room and a kitchen with everything in it.', 17000, 34000, '{Sector 62}', 'private', 2, '{man,woman}', 20, '{wifi,furnished,ac,bathroom,kitchen,water,power,parking,security}', '{living-table,kitchen-blue}'),
  (3, 'Riya', 'have', 'Cosy room with tall windows', 'Friends come over on Fridays, and it is quiet the rest of the week. The metro is a short walk away.', 16500, 30000, '{Indirapuram}', 'private', 3, '{woman,man}', 5, '{wifi,furnished,washing,fridge,kitchen,geyser,balcony,cleaning}', '{bed-evening,hall-sunny}'),
  (4, 'Meera', 'have', 'Room share in Saket, all bills included', 'Two beds in a large room, shared with a second-year student. The cook comes twice a day.', 9500, 9500, '{Saket}', 'shared', 4, '{woman,man}', 0, '{wifi,furnished,cook,cleaning,water,security}', '{}'),
  (5, 'Kabir', 'need', 'Quiet engineer looking for a room in Noida', 'I leave at nine and am back by seven. Football on Sundays.', 18000, null, '{Sector 62,Sector 50 to 52}', null, null, '{man,woman}', 25, '{wifi,furnished,washing}', '{}'),
  (6, 'Ishita', 'need', 'Student looking for a room close to Amity', 'I run early in the morning and study in the evening.', 15000, null, '{Sector 125 to 137,Sector 62}', null, null, '{woman,man}', 32, '{wifi,kitchen}', '{}'),
  (7, 'Rohit', 'together', 'Let’s share a 3 BHK near Sector 62', 'I already know one good flat. Two more people and we can take it.', 16000, null, '{Sector 62,Indirapuram}', null, 3, '{man,woman}', 30, '{wifi,balcony,kitchen}', '{}'),
  (8, 'Shweta', 'together', 'Two of us, looking for a third', 'We want a bright flat with a proper kitchen and no fuss about food.', 19000, null, '{Sector 50 to 52}', null, 3, '{woman,man}', 30, '{wifi,kitchen,lift}', '{}')
) as s (n, owner, kind, title, description, rent, deposit, areas, room_type, occupancy, open_to, in_days, amenities, photos);

insert into public.room_listings (id, owner_id, kind, title, description, rent, deposit, city, area_ids, room_type,
  occupancy, open_to, move_in, fresh_until, created_at)
select s.id, p.id, s.kind, s.title, s.description, s.rent, s.deposit, 'Delhi NCR',
  (select array_agg(l.id order by l.id) from public.localities l where l.city = 'Delhi NCR' and l.name = any (s.areas::text[])),
  s.room_type, s.occupancy, s.open_to::text[], current_date + s.in_days, current_date + 180, now() - make_interval(hours => s.n)
from sample_room s join public.profiles p on p.is_demo and p.first_name = s.owner
on conflict (id) do nothing;

insert into public.room_amenities (room_id, amenity)
select s.id, unnest(s.amenities::text[]) from sample_room s join public.room_listings r on r.id = s.id
on conflict do nothing;

insert into public.room_images (room_id, position, path)
select s.id, place, 'sample/' || photo
from sample_room s join public.room_listings r on r.id = s.id
cross join lateral unnest(s.photos::text[]) with ordinality as given (photo, place)
on conflict do nothing;

commit;
