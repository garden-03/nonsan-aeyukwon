-- Add administrator-managed boards without moving existing posts or applications.
begin;

alter table public.site_posts drop constraint site_posts_b_check;
alter table public.site_posts add constraint site_posts_b_check
  check (b in ('greeting', 'about', 'notice', 'announce', 'newsletter', 'archive',
    'program', 'meal', 'nutrition', 'gallery', 'free', 'suggest', 'qna',
    'donate', 'volunteer', 'donation-board', 'volunteer-board'));

commit;
