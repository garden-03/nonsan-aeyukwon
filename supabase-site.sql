-- Operator accounts are explicitly approved in site_admins by the dashboard owner.
-- Never put a service-role key in the site.
create table public.site_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.site_admins enable row level security;
revoke all on public.site_admins from public, anon, authenticated;

create function public.is_site_admin() returns boolean
language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.site_admins where user_id = (select auth.uid())) $$;
revoke all on function public.is_site_admin() from public, anon;
grant execute on function public.is_site_admin() to authenticated;

create table public.site_posts (
  id text primary key check (id ~ '^p[0-9]{13}$'),
  collection text not null check (collection in ('posts', 'community')),
  b text not null check (b in ('greeting', 'about', 'notice', 'announce', 'newsletter', 'archive', 'program', 'meal', 'nutrition', 'gallery', 'free', 'suggest', 'qna', 'donate', 'volunteer', 'donation-board', 'volunteer-board')),
  t text not null check (char_length(t) between 1 and 120),
  w text not null check (char_length(w) between 1 and 60),
  d text not null check (d ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
  c text not null check (char_length(c) <= 10000),
  ts bigint not null,
  category text check (category in ('children', 'volunteer', 'support')),
  attachments jsonb check (jsonb_typeof(attachments) = 'array' and jsonb_array_length(attachments) <= 10 and octet_length(attachments::text) <= 8192),
  check ((collection = 'community') = (b in ('free', 'suggest', 'qna')))
);
alter table public.site_posts enable row level security;
revoke all on public.site_posts from public, anon, authenticated;
grant select on public.site_posts to anon, authenticated;
grant insert, update, delete on public.site_posts to authenticated;
create policy "public posts are readable" on public.site_posts for select to anon, authenticated using (true);
create policy "operators manage posts" on public.site_posts for all to authenticated
  using ((select public.is_site_admin())) with check ((select public.is_site_admin()));

alter table public.volunteer_test_applications add column status text not null default '접수'
  check (status in ('접수', '확정'));
grant select, delete on public.volunteer_test_applications to authenticated;
grant update (status) on public.volunteer_test_applications to authenticated;
create policy "operators read test applications" on public.volunteer_test_applications for select to authenticated
  using ((select public.is_site_admin()));
create policy "operators update test applications" on public.volunteer_test_applications for update to authenticated
  using ((select public.is_site_admin())) with check ((select public.is_site_admin()));
create policy "operators delete test applications" on public.volunteer_test_applications for delete to authenticated
  using ((select public.is_site_admin()));

-- Uploads go through the authenticated, signature-checking Edge Function only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-posts', 'site-posts', true, 52428800,
  array['application/pdf', 'image/png', 'image/jpeg', 'image/gif', 'image/webp']);
