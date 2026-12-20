-- =============================================================================
-- HW Chatbot - Phase 2
-- Row Level Security policies
--
-- Model:
--   * anon: no access to tenant data
--   * authenticated: access only through organization membership
--   * service_role: bypasses RLS; used by trusted server code that scopes queries
--
-- FORCE RLS is intentionally not used: SECURITY DEFINER helpers run as the
-- table owner and would otherwise recurse through the policies they serve.
-- =============================================================================

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.platform_admins enable row level security;
alter table public.websites enable row level security;
alter table public.chatbots enable row level security;
alter table public.knowledge_sources enable row level security;
alter table public.knowledge_documents enable row level security;
alter table public.knowledge_chunks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_logs enable row level security;
alter table public.api_keys enable row level security;

-- Profiles --------------------------------------------------------------------
create policy profiles_select_self_teammates_or_admin
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or public.shares_organization_with(id)
    or public.is_platform_admin()
  );

create policy profiles_update_self
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Organizations ---------------------------------------------------------------
create policy organizations_select_members_or_admin
  on public.organizations for select to authenticated
  using (public.is_organization_member(id) or public.is_platform_admin());

create policy organizations_update_admins
  on public.organizations for update to authenticated
  using (public.has_organization_role(id, array['organization_owner', 'organization_admin']))
  with check (public.has_organization_role(id, array['organization_owner', 'organization_admin']));

-- Organization members --------------------------------------------------------
create policy organization_members_select
  on public.organization_members for select to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_organization_member(organization_id)
    or public.is_platform_admin()
  );

create policy organization_members_insert_admins
  on public.organization_members for insert to authenticated
  with check (
    public.has_organization_role(
      organization_id,
      array['organization_owner', 'organization_admin']
    )
    and (
      role <> 'organization_owner'
      or public.has_organization_role(organization_id, array['organization_owner'])
    )
  );

create policy organization_members_update_owners
  on public.organization_members for update to authenticated
  using (public.has_organization_role(organization_id, array['organization_owner']))
  with check (public.has_organization_role(organization_id, array['organization_owner']));

create policy organization_members_delete
  on public.organization_members for delete to authenticated
  using (
    public.has_organization_role(organization_id, array['organization_owner'])
    or user_id = (select auth.uid())
  );

-- Platform admins -------------------------------------------------------------
-- Read-only to clients. Rows are managed exclusively with the service role.
create policy platform_admins_select_self_or_admin
  on public.platform_admins for select to authenticated
  using (user_id = (select auth.uid()) or public.is_platform_admin());

-- Websites --------------------------------------------------------------------
create policy websites_select_members_or_admin
  on public.websites for select to authenticated
  using (public.is_organization_member(organization_id) or public.is_platform_admin());

create policy websites_insert_admins
  on public.websites for insert to authenticated
  with check (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

create policy websites_update_admins
  on public.websites for update to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ))
  with check (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

create policy websites_delete_admins
  on public.websites for delete to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

-- Chatbots --------------------------------------------------------------------
create policy chatbots_select_members_or_admin
  on public.chatbots for select to authenticated
  using (public.is_organization_member(organization_id) or public.is_platform_admin());

create policy chatbots_insert_admins
  on public.chatbots for insert to authenticated
  with check (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

create policy chatbots_update_admins
  on public.chatbots for update to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ))
  with check (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

create policy chatbots_delete_admins
  on public.chatbots for delete to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

-- Knowledge sources -----------------------------------------------------------
create policy knowledge_sources_select_members_or_admin
  on public.knowledge_sources for select to authenticated
  using (public.is_organization_member(organization_id) or public.is_platform_admin());

create policy knowledge_sources_insert_admins
  on public.knowledge_sources for insert to authenticated
  with check (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

create policy knowledge_sources_update_admins
  on public.knowledge_sources for update to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ))
  with check (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

create policy knowledge_sources_delete_admins
  on public.knowledge_sources for delete to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

-- Knowledge documents and chunks ---------------------------------------------
-- Readable by members; written only by the ingestion worker (service role).
create policy knowledge_documents_select_members_or_admin
  on public.knowledge_documents for select to authenticated
  using (public.is_organization_member(organization_id) or public.is_platform_admin());

create policy knowledge_chunks_select_members_or_admin
  on public.knowledge_chunks for select to authenticated
  using (public.is_organization_member(organization_id) or public.is_platform_admin());

-- Conversations ---------------------------------------------------------------
create policy conversations_select_members_or_admin
  on public.conversations for select to authenticated
  using (public.is_organization_member(organization_id) or public.is_platform_admin());

create policy conversations_update_admins
  on public.conversations for update to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ))
  with check (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

create policy conversations_delete_admins
  on public.conversations for delete to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

-- Messages --------------------------------------------------------------------
-- Read-only to clients; written by the chat engine with the service role.
create policy messages_select_members_or_admin
  on public.messages for select to authenticated
  using (public.is_organization_member(organization_id) or public.is_platform_admin());

-- Subscription plans ----------------------------------------------------------
create policy subscription_plans_select_authenticated
  on public.subscription_plans for select to authenticated
  using (true);

-- Subscriptions ---------------------------------------------------------------
create policy subscriptions_select_members_or_admin
  on public.subscriptions for select to authenticated
  using (public.is_organization_member(organization_id) or public.is_platform_admin());

-- Usage logs ------------------------------------------------------------------
create policy usage_logs_select_members_or_admin
  on public.usage_logs for select to authenticated
  using (public.is_organization_member(organization_id) or public.is_platform_admin());

-- API keys --------------------------------------------------------------------
create policy api_keys_select_admins
  on public.api_keys for select to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

create policy api_keys_insert_admins
  on public.api_keys for insert to authenticated
  with check (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

create policy api_keys_update_admins
  on public.api_keys for update to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ))
  with check (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));

create policy api_keys_delete_admins
  on public.api_keys for delete to authenticated
  using (public.has_organization_role(
    organization_id, array['organization_owner', 'organization_admin']
  ));
