-- =============================================================================
-- HW Chatbot - Phase 2
-- Fix: the last-owner guard must not block deleting the organization itself.
--
-- Cascading membership deletes run after the organization row is removed, so
-- the guard is skipped when the organization no longer exists. Direct removal
-- of the final owner is still rejected.
-- =============================================================================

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

    -- Organization is being deleted: allow its memberships to cascade.
    if not exists (select 1 from public.organizations where id = old.organization_id) then
      if tg_op = 'DELETE' then
        return old;
      end if;
      return new;
    end if;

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
