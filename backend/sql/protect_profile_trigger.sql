-- Purpose: students ko apna role ya is_active badalne se rokna (privilege escalation protection)
-- Depends on: public.is_admin() function (pehle se mojood hona chahiye)
-- Verified: hack test passed on Dec 4, 2026

create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() null = server (service key) ya SQL editor, wahan allowed hai
  if auth.uid() is not null and not public.is_admin() then
    if new.role is distinct from old.role
       or new.is_active is distinct from old.is_active then
      raise exception 'Not allowed to change role or is_active';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_privileged on public.profiles;
create trigger trg_protect_profile_privileged
before update on public.profiles
for each row
execute function public.protect_profile_privileged_columns();