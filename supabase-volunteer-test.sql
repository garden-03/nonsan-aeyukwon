-- Test applications only. No free-text or personal information is accepted.
-- Administrators inspect and remove test rows in Supabase Table Editor.
-- Anonymous reads and changes are denied; inserts are restricted by column
-- privileges and constraints. The identity limit bounds test storage, but
-- does not replace request-rate limiting before any production deployment.
create table public.volunteer_test_applications (
  id bigint generated always as identity primary key check (id <= 10000),
  created_at timestamptz not null default now(),
  activity text not null check (activity in ('학습 멘토링', '급식 보조', '환경 정리', '예체능 활동', '기타')),
  people smallint not null check (people between 1 and 100),
  preferred_date date check (preferred_date between date '2026-01-01' and date '2035-12-31')
);

alter table public.volunteer_test_applications enable row level security;
revoke all on public.volunteer_test_applications from public, anon, authenticated;
grant insert (activity, people, preferred_date) on public.volunteer_test_applications to anon, authenticated;
create policy "insert synthetic volunteer applications"
  on public.volunteer_test_applications for insert to anon, authenticated
  with check (true);
