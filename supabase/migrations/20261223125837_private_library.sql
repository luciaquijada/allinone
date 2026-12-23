-- Enrollment stays invitation-only. Email confirmation must never grant editorial rights.
drop trigger if exists bind_confirmed_owner on auth.users;
drop function if exists allinone_private.bind_owner();

create table public.allinone_saves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  title text not null check(length(trim(title)) between 1 and 80),
  url text not null check(length(url) <= 2048 and url ~ '^https?://[^/@[:space:]]+[.][^/@[:space:]]+(/[^[:space:]]*)?$'),
  description text not null default '' check(length(description) <= 320),
  description_en text not null default '' check(length(description_en) <= 320),
  category text not null check(category in ('Webs','Repositorios','Herramientas','Diseño','IA','Lecturas')),
  folder text not null default '' check(length(folder) <= 60),
  tags text not null default '' check(length(tags) <= 180),
  note text not null default '' check(length(note) <= 2000),
  favorite boolean not null default false,
  pending boolean not null default false,
  unique(user_id,url)
);
create index saves_recent on public.allinone_saves(user_id,created_at desc,id);
alter table public.allinone_saves enable row level security;
revoke all on public.allinone_saves from public, anon, authenticated;
grant select, delete,
  insert(title,url,description,description_en,category,folder,tags,note,favorite,pending),
  update(title,url,description,description_en,category,folder,tags,note,favorite,pending)
  on public.allinone_saves to authenticated;
create policy "Own library only" on public.allinone_saves for all to authenticated
using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
