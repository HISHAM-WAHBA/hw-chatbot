-- =============================================================================
-- HW Chatbot - Phase 2
-- Explicit API role grants
--
-- Supabase's default privileges do not reliably cover tables created through
-- SQL migrations, which leaves PostgREST returning "permission denied".
-- Grants are explicit and future objects are covered by default privileges.
-- RLS remains the authorization gate for every row.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

grant usage, select on all sequences in schema public to authenticated, service_role;

alter default privileges in schema public
  grant select on tables to anon;
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant all on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to authenticated, service_role;
