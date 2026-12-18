-- Visitor posts are public immediately; only administrators can edit or delete them.
begin;

create function public.submit_community_post(
  p_board text, p_title text, p_author text, p_content text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  post_time bigint;
  post_id text;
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

  insert into public.site_posts (id, collection, b, t, w, d, c, ts)
  values (post_id, 'community', p_board, title, author,
          pg_catalog.to_char(pg_catalog.clock_timestamp() at time zone 'Asia/Seoul', 'YYYY-MM-DD'),
          p_content, post_time);
end;
$$;
revoke all on function public.submit_community_post(text, text, text, text) from public, anon, authenticated;
grant execute on function public.submit_community_post(text, text, text, text) to anon, authenticated;

commit;
