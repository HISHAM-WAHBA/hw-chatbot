-- =============================================================================
-- HW Chatbot - Phase 2
-- RLS helper functions, onboarding RPC and tenancy triggers
--
-- Every SECURITY DEFINER function pins an empty search_path and fully
-- qualifies object names to prevent search_path hijacking.
-- =============================================================================

-- Membership checks -----------------------------------------------------------
create or replace function public.is_organization_member(org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = org_id
      and m.user_id = auth.uid()
  );
$$;

create or replace function public.has_organization_role(org_id uuid, allowed_roles text[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members m
    where m.organization_id = org_id
      and m.user_id = auth.uid()
      and m.role = any (allowed_roles)
  );
$$;

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.platform_admins a where a.user_id = auth.uid()
  );
$$;

create or replace function public.shares_organization_with(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.organization_members mine
    join public.organization_members theirs
      on theirs.organization_id = mine.organization_id
    where mine.user_id = auth.uid()
      and theirs.user_id = target_user
  );
$$;

revoke all on function public.is_organization_member(uuid) from public;
revoke all on function public.has_organization_role(uuid, text[]) from public;
revoke all on function public.is_platform_admin() from public;
revoke all on function public.shares_organization_with(uuid) from public;

grant execute on function public.is_organization_member(uuid) to authenticated, service_role;
grant execute on function public.has_organization_role(uuid, text[]) to authenticated, service_role;
grant execute on function public.is_platform_admin() to authenticated, service_role;
grant execute on function public.shares_organization_with(uuid) to authenticated, service_role;

-- Organization onboarding ----------------------------------------------------
-- Creates the organization and its first owner atomically. The caller can
-- never choose an organization they do not own through this RPC.
create or replace function public.create_organization(org_name text, org_slug text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  new_id uuid;
begin
  if caller is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  insert into public.organizations (name, slug)
  values (org_name, org_slug)
  returning id into new_id;

  insert into public.organization_members (organization_id, user_id, role)
  values (new_id, caller, 'organization_owner');

  return new_id;
end;
$$;

revoke all on function public.create_organization(text, text) from public;
grant execute on function public.create_organization(text, text) to authenticated;

-- An organization must always keep at least one owner ------------------------
create or replace function public.protect_last_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  remaining_owners integer;
begin
  if old.role = 'organization_owner'
     and (tg_op = 'DELETE' or new.role <> 'organization_owner') then
    select count(*)
    into remaining_owners
    from public.organization_members
    where organization_id = old.organization_id
      and role = 'organization_owner'
      and id <> old.id;

    if remaining_owners = 0 then
      raise exception 'An organization must keep at least one owner'
        using errcode = '23514';
    end if;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

create trigger organization_members_protect_last_owner
  before update or delete on public.organization_members
  for each row execute function public.protect_last_owner();

-- Membership identity is immutable (no moving rows across tenants/users) ----
create or replace function public.protect_membership_identity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.organization_id <> old.organization_id or new.user_id <> old.user_id then
    raise exception 'organization_id and user_id cannot be changed'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger organization_members_immutable_identity
  before update on public.organization_members
  for each row execute function public.protect_membership_identity();
