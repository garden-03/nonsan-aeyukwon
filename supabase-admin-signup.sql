-- Apply once after supabase-site.sql. Review requests and grant access in Supabase.
begin;
create table public.site_admin_requests (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.site_admin_requests enable row level security;
revoke all on public.site_admin_requests from public, anon, authenticated;

create function public.record_admin_request() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.raw_user_meta_data->>'admin_request' = 'true'
     and new.raw_user_meta_data->>'admin_consent' = 'true' then
    insert into public.site_admin_requests (user_id) values (new.id);
  end if;
  return new;
end
$$;
revoke all on function public.record_admin_request() from public, anon, authenticated;
create trigger record_admin_request after insert on auth.users
for each row execute function public.record_admin_request();

create function public.admin_signup_ready() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from pg_catalog.pg_trigger
    where tgrelid = 'auth.users'::pg_catalog.regclass
      and tgname = 'record_admin_request' and tgenabled <> 'D'
  )
$$;
revoke all on function public.admin_signup_ready() from public, anon, authenticated;
grant execute on function public.admin_signup_ready() to anon, authenticated;
commit;

-- Run separately in the Supabase SQL editor to review pending requests:
-- select r.user_id, u.email, r.created_at, u.email_confirmed_at
-- from public.site_admin_requests r
-- join auth.users u on u.id = r.user_id
-- order by r.created_at;
--
-- To approve one verified request, replace the UUID and run separately.
-- Do not run until the identity has been confirmed:
-- with approved as (
--   insert into public.site_admins (user_id)
--   select r.user_id
--   from public.site_admin_requests r
--   join auth.users u on u.id = r.user_id
--   where r.user_id = '00000000-0000-0000-0000-000000000000'::uuid
--     and u.email_confirmed_at is not null
--   on conflict (user_id) do nothing
--   returning user_id
-- )
-- delete from public.site_admin_requests
-- where user_id in (select user_id from approved);
