create table public.team_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email)),
  user_id uuid,
  created_at timestamptz not null default now()
);
create index team_invites_user_id_idx on public.team_invites (user_id);
grant select, insert, delete on public.team_invites to authenticated;
grant all on public.team_invites to service_role;
alter table public.team_invites enable row level security;
create policy "Owner reads team" on public.team_invites
  for select to authenticated using ((select public.has_role((select auth.uid()), 'owner')));
create policy "Owner adds team members" on public.team_invites
  for insert to authenticated with check ((select public.has_role((select auth.uid()), 'owner')) and user_id is null);
create policy "Owner removes team members" on public.team_invites
  for delete to authenticated using ((select public.has_role((select auth.uid()), 'owner')));

-- First confirmed account becomes owner; invited emails get dashboard access
create or replace function public.grant_first_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null then
    perform pg_advisory_xact_lock(hashtext('grant_first_admin'));
    if not exists (select 1 from public.user_roles where role = 'owner') then
      insert into public.user_roles (user_id, role) values (new.id, 'owner'), (new.id, 'admin')
      on conflict (user_id, role) do nothing;
    elsif exists (select 1 from public.team_invites where email = lower(new.email)) then
      insert into public.user_roles (user_id, role) values (new.id, 'admin')
      on conflict (user_id, role) do nothing;
      update public.team_invites set user_id = new.id where email = lower(new.email);
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.grant_first_admin() from public, anon, authenticated;

-- Inviting an email that already has a confirmed account grants access straight away
create or replace function public.team_invite_link_existing()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  _uid uuid;
begin
  select id into _uid from auth.users
  where lower(email) = new.email and email_confirmed_at is not null
  limit 1;
  if _uid is not null then
    new.user_id = _uid;
    insert into public.user_roles (user_id, role) values (_uid, 'admin')
    on conflict (user_id, role) do nothing;
  else
    new.user_id = null;
  end if;
  return new;
end;
$$;
revoke execute on function public.team_invite_link_existing() from public, anon, authenticated;
create trigger team_invites_link_existing before insert on public.team_invites
  for each row execute function public.team_invite_link_existing();

-- Removing a team member removes their dashboard access (never the owner's)
create or replace function public.team_invite_revoke()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.user_id is not null and not public.has_role(old.user_id, 'owner') then
    delete from public.user_roles where user_id = old.user_id and role = 'admin';
  end if;
  return old;
end;
$$;
revoke execute on function public.team_invite_revoke() from public, anon, authenticated;
create trigger team_invites_revoke after delete on public.team_invites
  for each row execute function public.team_invite_revoke();

-- Photo uploads
create policy "Team uploads media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Team updates media" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id = 'media' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Team deletes media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (select public.has_role((select auth.uid()), 'admin')));
