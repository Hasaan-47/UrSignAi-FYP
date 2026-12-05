-- UrSignAI: admin role setup 

-- 1) role enum must contain 'admin' 
alter type user_role add value if not exists 'admin';

-- 2) account active flag, used to deactivate users
alter table public.profiles
  add column if not exists is_active boolean not null default true;

-- 3) block students from changing their own role / is_active
create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- auth.uid() null = server (service key) or SQL editor, allowed there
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