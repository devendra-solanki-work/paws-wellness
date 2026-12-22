create or replace function public.grant_first_admin()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null then
    if lower(new.email) = 'devendra.solanki.work@gmail.com' then
      insert into public.user_roles (user_id, role) values (new.id, 'owner'), (new.id, 'admin')
      on conflict (user_id, role) do nothing;
    end if;
    if exists (select 1 from public.team_invites where email = lower(new.email)) then
      insert into public.user_roles (user_id, role) values (new.id, 'admin')
      on conflict (user_id, role) do nothing;
      update public.team_invites set user_id = new.id where email = lower(new.email);
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function public.grant_first_admin() from public, anon, authenticated;