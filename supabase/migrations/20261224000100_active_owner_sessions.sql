-- PostgREST validates the JWT. Also require an unrevoked Supabase session.
create function allinone_private.session_active()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.sessions s
    where s.id = nullif(auth.jwt()->>'session_id', '')::uuid
      and s.user_id = auth.uid()
      and (s.not_after is null or s.not_after > now())
  )
$$;
revoke all on function allinone_private.session_active() from public, anon;
grant execute on function allinone_private.session_active() to authenticated;

-- The three link write policies already depend on this membership row.
create policy "Require active owner session" on public.allinone_owner
as restrictive for select to authenticated
using ((select allinone_private.session_active()));

-- A password login alone must not qualify as a fresh email verification.
create function public.allinone_recent_email_verification()
returns boolean language sql stable security invoker set search_path = '' as $$
  select exists (
    select 1 from public.allinone_owner o
    where o.user_id = auth.uid()
      and exists (
        select 1 from jsonb_array_elements(auth.jwt()->'amr') as a
        where a->>'method' = 'otp'
          and (a->>'timestamp')::bigint between
            extract(epoch from now()) - 900 and extract(epoch from now()) + 30
      )
  )
$$;
revoke all on function public.allinone_recent_email_verification() from public, anon;
grant execute on function public.allinone_recent_email_verification() to authenticated;
notify pgrst, 'reload schema';
