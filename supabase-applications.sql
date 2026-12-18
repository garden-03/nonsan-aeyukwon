-- Apply only after approving production collection and verifying the backup policy.
-- The scheduled job removes live application records one year after receipt.
begin;

create extension if not exists pg_cron;

create table public.site_applications (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('volunteer', 'donation')),
  name text not null check (char_length(name) between 1 and 60),
  phone text not null check (phone ~ '^[0-9+() -]{9,24}$' and char_length(regexp_replace(phone, '[^0-9]', '', 'g')) between 9 and 15),
  category text not null,
  people smallint,
  preferred_date date,
  message text not null default '' check (char_length(message) <= 500),
  consent_at timestamptz not null default now(),
  status text not null default '접수' check (status in ('접수', '처리완료')),
  check (
    (kind = 'volunteer' and category in ('학습 멘토링', '급식 보조', '환경 정리', '예체능 활동', '기타')
      and people is not null and people between 1 and 100 and message = '')
    or
    (kind = 'donation' and category in ('결연후원', '시설후원')
      and people is null and preferred_date is null)
  )
);

alter table public.site_applications enable row level security;
revoke all on public.site_applications from public, anon, authenticated;
grant select, delete on public.site_applications to authenticated;
grant update (status) on public.site_applications to authenticated;
create policy "administrators read applications" on public.site_applications
  for select to authenticated using ((select public.is_site_admin()));
create policy "administrators update applications" on public.site_applications
  for update to authenticated using ((select public.is_site_admin()))
  with check ((select public.is_site_admin()));
create policy "administrators delete applications" on public.site_applications
  for delete to authenticated using ((select public.is_site_admin()));

create index site_applications_kind_created_idx on public.site_applications (kind, created_at desc, id desc);

select cron.schedule(
  'site-applications-retention',
  '0 * * * *',
  $job$delete from public.site_applications where created_at <= now() - interval '1 year'$job$
);

create function public.submit_site_application(
  p_kind text, p_name text, p_phone text, p_category text, p_people integer,
  p_preferred_date date, p_message text, p_consent boolean
) returns void
language plpgsql security definer set search_path = ''
as $$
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
    (kind, name, phone, category, people, preferred_date, message)
  values
    (p_kind, pg_catalog.btrim(p_name), pg_catalog.btrim(p_phone), p_category,
     p_people, p_preferred_date, coalesce(pg_catalog.btrim(p_message), ''));
end;
$$;
revoke all on function public.submit_site_application(text, text, text, text, integer, date, text, boolean)
  from public, anon, authenticated;
grant execute on function public.submit_site_application(text, text, text, text, integer, date, text, boolean)
  to anon, authenticated;

commit;
