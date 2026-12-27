-- Some sample people send every tester a key, so a tester who sends one back gets a match and can try the chat.
-- Run this after add.sql, once the testers are listed. Running it again does nothing for keys that are already there.
insert into public.swipes (swiper_id, target_id, action, note)
select p.id, t.user_id,
  case p.first_name when 'Kabir' then 'super' else 'key' end,
  case p.first_name when 'Kabir' then 'Your flat is close to my office. Chai sometime?' end
from public.profiles p cross join private.testers t
where p.is_demo and p.first_name in ('Rohit', 'Kabir', 'Sameer', 'Pranav', 'Joel', 'Vikram', 'Shweta', 'Ishita', 'Farah')
on conflict do nothing;
