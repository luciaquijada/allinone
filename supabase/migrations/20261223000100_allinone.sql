create table public.allinone_owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users(id) on delete cascade
);
alter table public.allinone_owner enable row level security;
revoke all on public.allinone_owner from public, anon, authenticated;
grant select (user_id) on public.allinone_owner to authenticated;
create policy "Read own membership" on public.allinone_owner for select to authenticated
using (user_id = (select auth.uid()));

create table public.allinone_links (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  title text not null check (length(trim(title)) between 1 and 80),
  url text unique not null check (length(url) <= 2048 and url ~ '^https?://[^/@[:space:]]+[.][^/@[:space:]]+(/[^[:space:]]*)?$'),
  description text not null default '' check (length(description) <= 160),
  category text not null check (category in ('Webs','Repositorios','Herramientas','Diseño','IA','Lecturas'))
);
create index allinone_recent on public.allinone_links (created_at desc,id);
alter table public.allinone_links enable row level security;
revoke all on public.allinone_links from public, anon, authenticated;
grant select on public.allinone_links to anon, authenticated;
grant insert (title,url,description,category), update (title,url,description,category), delete
on public.allinone_links to authenticated;
create policy "Public collection" on public.allinone_links for select to anon, authenticated using (true);
create policy "Only owner inserts" on public.allinone_links for insert to authenticated
with check ((select auth.uid()) in (select user_id from public.allinone_owner));
create policy "Only owner edits" on public.allinone_links for update to authenticated
using ((select auth.uid()) in (select user_id from public.allinone_owner))
with check ((select auth.uid()) in (select user_id from public.allinone_owner));
create policy "Only owner deletes" on public.allinone_links for delete to authenticated
using ((select auth.uid()) in (select user_id from public.allinone_owner));
