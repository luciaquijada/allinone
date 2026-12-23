-- A single-use enrollment approval provisioned outside version control.
create schema if not exists allinone_private;
revoke all on schema allinone_private from public, anon, authenticated;
create table allinone_private.enrollment (
  singleton boolean primary key default true check(singleton),
  email_digest bytea not null,
  ticket_digest bytea not null,
  expires_at timestamptz not null
);
alter table allinone_private.enrollment enable row level security;

create function allinone_private.enroll()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    delete from allinone_private.enrollment
      where email_digest = sha256(convert_to(lower(new.email),'UTF8'))
        and ticket_digest = sha256(convert_to(new.raw_user_meta_data->>'ticket','UTF8'))
        and expires_at > now();
    if not found then
      raise exception 'Registration disabled';
    end if;
    new.raw_user_meta_data := new.raw_user_meta_data - 'ticket';
  end if;
  return new;
end;
$$;
revoke all on function allinone_private.enroll() from public, anon, authenticated;
create trigger require_enrollment before insert on auth.users
for each row execute function allinone_private.enroll();

create function allinone_private.bind_owner()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.allinone_owner(user_id) values(new.id);
  return new;
end;
$$;
revoke all on function allinone_private.bind_owner() from public, anon, authenticated;
create trigger bind_confirmed_owner after update of email_confirmed_at on auth.users
for each row when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
execute function allinone_private.bind_owner();
