-- Takes out every sample person, their swipes and the list of testers. Real members are not touched.
begin;
delete from auth.users u using public.profiles p where p.id = u.id and p.is_demo;
delete from private.testers;
commit;
