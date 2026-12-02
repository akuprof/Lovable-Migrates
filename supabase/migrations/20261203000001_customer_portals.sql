-- Apply to every isolated customer project before creating customer accounts.
create or replace function public.is_portal_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles where user_id = auth.uid() and role = 'admin'
  );
$$;

revoke all on function public.is_portal_admin() from public;
grant execute on function public.is_portal_admin() to authenticated;

-- The role table is provisioned by the platform operator through the SQL editor.
drop policy if exists "Authenticated can read roles" on public.user_roles;
drop policy if exists "Admins can manage roles" on public.user_roles;
create policy "Read own portal roles" on public.user_roles
  for select to authenticated using (user_id = auth.uid());
revoke insert, update, delete on public.user_roles from anon, authenticated;

drop policy if exists "Authenticated can manage posts" on public.news_posts;
create policy "Portal admins manage posts" on public.news_posts
  for all to authenticated using (public.is_portal_admin()) with check (public.is_portal_admin());

drop policy if exists "Authenticated users can manage ads" on public.ads;
create policy "Portal admins manage ads" on public.ads
  for all to authenticated using (public.is_portal_admin()) with check (public.is_portal_admin());

drop policy if exists "Authenticated can manage channel settings" on public.channel_settings;
create policy "Portal admins manage channel settings" on public.channel_settings
  for all to authenticated using (public.is_portal_admin()) with check (public.is_portal_admin());

drop policy if exists "Authenticated can manage social settings" on public.social_publish_settings;
create policy "Portal admins manage social settings" on public.social_publish_settings
  for all to authenticated using (public.is_portal_admin()) with check (public.is_portal_admin());

drop policy if exists "Authenticated can read views" on public.page_view_events;
drop policy if exists "Authenticated can insert views" on public.page_view_events;
create policy "Portal admins read views" on public.page_view_events
  for select to authenticated using (public.is_portal_admin());
create policy "Visitors record page views" on public.page_view_events
  for insert to anon, authenticated
  with check (length(path) between 1 and 2048 and (viewer_id is null or viewer_id = auth.uid()));
grant insert on public.page_view_events to anon;
grant usage on sequence public.page_view_events_id_seq to anon;

create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  youtube_live_url text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
create policy "Visitors read site settings" on public.site_settings
  for select to anon, authenticated using (true);
create policy "Portal admins manage site settings" on public.site_settings
  for all to authenticated using (public.is_portal_admin()) with check (public.is_portal_admin());

alter table public.news_posts add column if not exists image_urls text[] default '{}';
alter table public.news_posts add column if not exists thumbnail_url text;
alter table public.news_posts add column if not exists video_aspect_ratio text;

create table public.portal_branding (
  id integer primary key default 1 check (id = 1),
  name text not null default 'செய்தித் தளம்' check (length(trim(name)) between 1 and 100),
  tagline text not null default '' check (length(tagline) <= 180),
  logo_url text not null default '' check (length(logo_url) <= 2048 and (logo_url = '' or logo_url like 'https://_%')),
  theme text not null default 'red' check (theme in ('red', 'blue', 'green', 'purple'))
);
insert into public.portal_branding default values;
alter table public.portal_branding enable row level security;
grant select on public.portal_branding to anon, authenticated;
grant update (name, tagline, logo_url, theme) on public.portal_branding to authenticated;
create policy "Visitors read portal branding" on public.portal_branding
  for select to anon, authenticated using (true);
create policy "Portal admins update branding" on public.portal_branding
  for update to authenticated using (public.is_portal_admin()) with check (public.is_portal_admin());

insert into storage.buckets (id, name, public)
values ('news-media', 'news-media', true)
on conflict (id) do nothing;
create policy "Portal admins manage news media" on storage.objects
  for all to authenticated
  using (bucket_id = 'news-media' and public.is_portal_admin())
  with check (bucket_id = 'news-media' and public.is_portal_admin());

-- The customer portal only renders image ads.
alter table public.ads add constraint customer_portal_image_ads check (type = 'image') not valid;

grant select on public.news_posts, public.ads, public.site_settings to anon, authenticated;
grant select on public.user_roles, public.page_view_events to authenticated;
grant insert on public.page_view_events to authenticated;
grant usage on sequence public.page_view_events_id_seq to authenticated;
grant insert, update, delete on public.news_posts, public.ads, public.site_settings to authenticated;
grant select, insert, update, delete on public.channel_settings, public.social_publish_settings to authenticated;
