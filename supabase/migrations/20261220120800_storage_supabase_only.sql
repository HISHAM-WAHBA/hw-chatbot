-- =============================================================================
-- HW Chatbot - Phase 2
-- Private knowledge storage bucket and policies (Supabase only)
--
-- Object path convention: <organization_id>/<chatbot_id>/<source_id>/<file>
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'knowledge',
  'knowledge',
  false,
  10485760,
  array['application/pdf', 'text/plain']
)
on conflict (id) do nothing;

-- Guarded UUID cast: a malformed path must be denied, never raise.
create policy knowledge_files_select_members
  on storage.objects for select to authenticated
  using (
    bucket_id = 'knowledge'
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.is_organization_member(((storage.foldername(name))[1])::uuid)
  );

create policy knowledge_files_insert_admins
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'knowledge'
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.has_organization_role(
      ((storage.foldername(name))[1])::uuid,
      array['organization_owner', 'organization_admin']
    )
  );

create policy knowledge_files_update_admins
  on storage.objects for update to authenticated
  using (
    bucket_id = 'knowledge'
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.has_organization_role(
      ((storage.foldername(name))[1])::uuid,
      array['organization_owner', 'organization_admin']
    )
  );

create policy knowledge_files_delete_admins
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'knowledge'
    and (storage.foldername(name))[1] ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.has_organization_role(
      ((storage.foldername(name))[1])::uuid,
      array['organization_owner', 'organization_admin']
    )
  );
