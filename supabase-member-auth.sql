-- 일반 회원(회원가입·로그인·닉네임·마이페이지) 기능 마이그레이션입니다.
-- 기존 SQL 파일들(supabase-site.sql, supabase-community-posts.sql, supabase-applications.sql,
-- supabase-admin-signup.sql)을 모두 적용한 뒤 Supabase SQL Editor에서 추가로 1회 실행합니다.
-- 기존 관리자 정책(public.is_site_admin() 기반)은 절대 완화하거나 삭제하지 않습니다.
-- 회원은 자신이 만든 행(user_id = auth.uid())에만 접근할 수 있습니다.
begin;

-- 1. community 글과 신청 내역에 회원 계정 id를 기록합니다.
--    로그인하지 않고 작성/신청한 기존 데이터는 user_id = null로 유지되어 이전과 동일하게 동작합니다.
alter table public.site_posts
  add column if not exists user_id uuid references auth.users(id) on delete set null;
alter table public.site_applications
  add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists site_posts_user_id_idx on public.site_posts (user_id);
create index if not exists site_applications_user_id_idx on public.site_applications (user_id);

-- 2. 테이블 권한 재확인 (기존 파일에서 부여한 권한과 동일하며, 추가 권한을 열지 않습니다.)
grant select on public.site_posts to anon, authenticated;
grant insert, update, delete on public.site_posts to authenticated;
grant select, delete on public.site_applications to authenticated;
grant update (status) on public.site_applications to authenticated;

-- 3. 회원 RLS 정책 (permissive 정책은 OR로 합쳐지므로 기존 관리자 정책은 그대로 유지됩니다.)
--    회원은 본인이 작성한 community 글만 삭제할 수 있습니다. (수정 권한은 부여하지 않음)
drop policy if exists "members delete own community posts" on public.site_posts;
create policy "members delete own community posts" on public.site_posts
  for delete to authenticated
  using (collection = 'community' and user_id = (select auth.uid()));

--    회원은 본인 신청 내역만 조회할 수 있습니다.
--    다른 사람의 이름·연락처·신청 내용은 RLS로 조회가 차단됩니다.
drop policy if exists "members read own applications" on public.site_applications;
create policy "members read own applications" on public.site_applications
  for select to authenticated
  using (user_id = (select auth.uid()));

-- 4. 회원 닉네임 프로필 테이블
create table if not exists public.member_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(btrim(nickname)) between 1 and 30),
  updated_at timestamptz not null default now()
);
alter table public.member_profiles enable row level security;
revoke all on public.member_profiles from public, anon, authenticated;
grant select, insert on public.member_profiles to authenticated;
grant update (nickname, updated_at) on public.member_profiles to authenticated;

drop policy if exists "members read own profile" on public.member_profiles;
create policy "members read own profile" on public.member_profiles
  for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists "admins read member profiles" on public.member_profiles;
create policy "admins read member profiles" on public.member_profiles
  for select to authenticated
  using ((select public.is_site_admin()));
drop policy if exists "members insert own profile" on public.member_profiles;
create policy "members insert own profile" on public.member_profiles
  for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "members update own profile" on public.member_profiles;
create policy "members update own profile" on public.member_profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- updated_at을 서버 시각으로 갱신합니다. (user_id 변경은 컬럼 권한과 RLS로 차단)
create or replace function public.touch_member_profile() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;
drop trigger if exists member_profiles_touch on public.member_profiles;
create trigger member_profiles_touch before update on public.member_profiles
for each row execute function public.touch_member_profile();

-- 5. RPC: community 글 등록 시 로그인한 회원의 user_id를 저장합니다. (비로그인 시 null)
--    기존 시그니처·검증·KST 날짜·rate limit은 그대로 유지합니다.
create or replace function public.submit_community_post(
  p_board text, p_title text, p_author text, p_content text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  post_time bigint;
  post_id text;
  member_id uuid := auth.uid();
  title text := pg_catalog.btrim(p_title);
  author text := coalesce(nullif(pg_catalog.btrim(p_author), ''), '익명');
begin
  if p_board is null or p_board not in ('free', 'suggest', 'qna')
    or title is null or pg_catalog.char_length(title) not between 1 and 120
    or pg_catalog.char_length(author) > 60
    or p_content is null or pg_catalog.char_length(p_content) > 10000 then
    raise exception 'Invalid community post' using errcode = '22023';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(629203103);
  post_time := (extract(epoch from pg_catalog.clock_timestamp()) * 1000)::bigint;
  if (select count(*) from public.site_posts
      where collection = 'community' and ts > post_time - 3600000) >= 100 then
    raise exception 'Community posting limit reached' using errcode = '54000';
  end if;
  post_id := 'p' || post_time::text;
  while exists (select 1 from public.site_posts where id = post_id) loop
    post_time := post_time + 1;
    post_id := 'p' || post_time::text;
  end loop;

  insert into public.site_posts (id, collection, b, t, w, d, c, ts, user_id)
  values (post_id, 'community', p_board, title, author,
          pg_catalog.to_char(pg_catalog.clock_timestamp() at time zone 'Asia/Seoul', 'YYYY-MM-DD'),
          p_content, post_time, member_id);
end;
$$;
revoke all on function public.submit_community_post(text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_community_post(text, text, text, text) to anon, authenticated;

-- 6. RPC: 봉사·후원 신청 시 로그인한 회원의 user_id를 저장합니다. (비로그인 시 null)
--    기존 시그니처·동의 확인·pg_cron 확인·rate limit은 그대로 유지합니다.
create or replace function public.submit_site_application(
  p_kind text, p_name text, p_phone text, p_category text, p_people integer,
  p_preferred_date date, p_message text, p_consent boolean
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  member_id uuid := auth.uid();
begin
  if p_consent is distinct from true then
    raise exception 'Consent required' using errcode = '22023';
  end if;
  if not exists (
    select 1 from cron.job where jobname = 'site-applications-retention' and active
  ) then
    raise exception 'Application service unavailable' using errcode = '55000';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(629203102);
  if (select count(*) from public.site_applications where created_at > now() - interval '1 hour') >= 100 then
    raise exception 'Application limit reached' using errcode = '54000';
  end if;
  insert into public.site_applications
    (kind, name, phone, category, people, preferred_date, message, user_id)
  values
    (p_kind, pg_catalog.btrim(p_name), pg_catalog.btrim(p_phone), p_category,
     p_people, p_preferred_date, coalesce(pg_catalog.btrim(p_message), ''), member_id);
end;
$$;
revoke all on function public.submit_site_application(text, text, text, text, integer, date, text, boolean)
  from public, anon, authenticated;
grant execute on function public.submit_site_application(text, text, text, text, integer, date, text, boolean)
  to anon, authenticated;

commit;
