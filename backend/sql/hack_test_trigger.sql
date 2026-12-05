-- Purpose: hack test, student khud ko admin banane ki koshish karta hai
-- Usage: STUDENT_UUID ko kisi real student ki id se replace karo (dono jagah), phir run karo
-- Expected result: ERROR P0001: Not allowed to change role or is_active
-- Verified: passed on Dec 4, 2026 (screenshot in docs)

begin;

-- student ban kar simulate karo (jaise app se student ka JWT aata hai)
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"STUDENT_UUID","role":"authenticated"}', true);

-- hack: student khud ko admin banane ki koshish kar raha hai
update public.profiles
set role = 'admin'
where id = 'STUDENT_UUID';

rollback;