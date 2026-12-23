-- An editorial grant is always manual. Abort if an old enrollment trigger remains.
do $$ begin
  if exists (select 1 from pg_trigger where tgrelid='auth.users'::regclass
             and tgname='bind_confirmed_owner') then
    raise exception 'Apply the private library migration before enabling signup';
  end if;
end $$;

create table public.allinone_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  handle text not null unique check(handle ~ '^[a-z0-9][a-z0-9_]{2,23}$'),
  display_name text not null check(length(trim(display_name)) between 1 and 48),
  bio text not null default '' check(length(bio)<=180)
);
alter table public.allinone_profiles enable row level security;
revoke all on public.allinone_profiles from public,anon,authenticated;
grant select on public.allinone_profiles to anon,authenticated;
grant insert(handle,display_name,bio),update(handle,display_name,bio) on public.allinone_profiles to authenticated;
create policy "Profiles are public" on public.allinone_profiles for select to anon,authenticated using(true);
create policy "Manage own profile" on public.allinone_profiles for all to authenticated
using (user_id=(select auth.uid())) with check (
  user_id=(select auth.uid()) and
  (handle not in ('quijadadev','allinone','admin','support') or
   user_id in (select user_id from public.allinone_owner))
);
insert into public.allinone_profiles(user_id,handle,display_name)
select user_id,'quijadadev','quijada dev' from public.allinone_owner;

create table public.allinone_follows (
  follower uuid default auth.uid() references public.allinone_profiles(user_id) on delete cascade,
  followed uuid references public.allinone_profiles(user_id) on delete cascade,
  primary key(follower, followed), check(follower<>followed)
);
create index follows_target on public.allinone_follows(followed);
alter table public.allinone_follows enable row level security;
revoke all on public.allinone_follows from public,anon,authenticated;
grant select,insert(followed),delete on public.allinone_follows to authenticated;
create policy "Own subscriptions" on public.allinone_follows for all to authenticated
using (follower=(select auth.uid())) with check (follower=(select auth.uid()));

-- Materialize only shareable fields. No read grant on private saves for other people.
alter table public.allinone_saves add column is_public boolean not null default false;
grant insert(is_public),update(is_public) on public.allinone_saves to authenticated;
create table public.allinone_posts (
  id uuid primary key references public.allinone_saves(id) on delete cascade,
  author uuid not null references public.allinone_profiles(user_id) on delete cascade,
  published_at timestamptz not null default now(),
  title text not null, url text not null, category text not null,
  description text not null, description_en text not null
);
create index profile_posts on public.allinone_posts(author,published_at desc);
alter table public.allinone_posts enable row level security;
revoke all on public.allinone_posts from public,anon,authenticated;
grant select on public.allinone_posts to anon,authenticated;
create policy "Read public posts" on public.allinone_posts for select to anon,authenticated using(true);

create function allinone_private.sync_post() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.user_id is distinct from (select auth.uid()) then
    raise exception 'Invalid author';
  end if;
  if new.is_public then
    insert into public.allinone_posts(id,author,title,url,category,description,description_en)
    values(new.id,new.user_id,new.title,new.url,new.category,new.description,new.description_en)
    on conflict(id) do update set title=excluded.title,url=excluded.url,
      category=excluded.category,description=excluded.description,description_en=excluded.description_en;
  elsif tg_op='UPDATE' and old.is_public then
    delete from public.allinone_posts where id=new.id;
  end if;
  return new;
end $$;
revoke all on function allinone_private.sync_post() from public,anon,authenticated;
create trigger sync_social_post after insert or update of is_public,title,url,category,description,description_en
on public.allinone_saves for each row execute function allinone_private.sync_post();

-- This only removes the old single-use invitation gate. Auth still verifies email.
drop trigger if exists require_enrollment on auth.users;
drop function if exists allinone_private.enroll();
