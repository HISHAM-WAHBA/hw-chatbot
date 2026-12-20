# Database Design

Status: Phase 2 schema implemented in `supabase/migrations/` and verified by the PGlite test suite
(`pnpm --filter @hw/database test`), then applied to a live Supabase project where auth, onboarding
and RLS isolation were verified end-to-end. pgvector search itself is exercised in Phase 4.

This document is the contract that the migrations satisfy.

## 1. Principles

- PostgreSQL (Supabase), normalized relational design.
- `organizations` is the tenant root; every tenant-owned row carries `organization_id`.
- UUID primary keys (`gen_random_uuid()`), `timestamptz` timestamps, explicit foreign keys.
- Constraints and indexes are part of the schema, not an afterthought.
- Row Level Security is enabled on every table exposed through the Supabase API.
- The service role bypasses RLS and is used only by trusted server code with explicit tenant scoping.
- Schema changes exist only as versioned files in `supabase/migrations/`.

## 2. Entity catalog

### Identity and tenancy

| Table                  | Purpose                                    | Key relationships                                          |
| ---------------------- | ------------------------------------------ | ---------------------------------------------------------- |
| `profiles`             | Application profile mirroring `auth.users` | PK references `auth.users(id)`; one row per user           |
| `organizations`        | Tenant root: name, slug, status, settings  | Has many members, websites, chatbots, subscriptions        |
| `organization_members` | User-to-organization membership with role  | `(organization_id, user_id)` unique; role check constraint |

Roles: `organization_owner`, `organization_admin`, `organization_member`. A separate
`platform_admins` table (or `profiles.platform_role`) grants the platform-level role, managed
server-side only.

### Product resources

| Table                 | Purpose                                       | Tenant scope                     |
| --------------------- | --------------------------------------------- | -------------------------------- |
| `websites`            | Embedding targets with allowed domains        | `organization_id`                |
| `chatbots`            | Independently configurable assistants         | `organization_id`, `website_id`  |
| `knowledge_sources`   | URL / sitemap / PDF / TXT / text / FAQ source | `organization_id`, `chatbot_id`  |
| `knowledge_documents` | Extracted document per source                 | `organization_id`, `source_id`   |
| `knowledge_chunks`    | Chunked text + `vector` embedding + metadata  | `organization_id`, `document_id` |

### Conversations and billing

| Table                | Purpose                                       | Tenant scope                         |
| -------------------- | --------------------------------------------- | ------------------------------------ |
| `conversations`      | A visitor session with a chatbot              | `organization_id`, `chatbot_id`      |
| `messages`           | User/assistant turns with token metadata      | `organization_id`, `conversation_id` |
| `usage_logs`         | Metered events (messages, tokens, cost)       | `organization_id`, `chatbot_id`      |
| `subscription_plans` | Starter / Professional / Business definitions | Global (no tenant)                   |
| `subscriptions`      | Organization's current plan and limits        | `organization_id`                    |
| `api_keys`           | Hashed server keys where securely required    | `organization_id`                    |

`api_keys` is created only if a real server-to-server use case requires it. Keys are stored hashed,
never in plaintext.

## 3. Relationships

```
auth.users 1─1 profiles
profiles n─n organizations        via organization_members (role)
organizations 1─n websites
organizations 1─n chatbots
websites 1─n chatbots
chatbots 1─n knowledge_sources
knowledge_sources 1─n knowledge_documents
knowledge_documents 1─n knowledge_chunks
chatbots 1─n conversations
conversations 1─n messages
organizations 1─n usage_logs
subscription_plans 1─n subscriptions ─1 organizations
```

All child rows cascade on tenant deletion unless retention (for example usage history) requires
`on delete restrict` or archival. Exact per-table behavior is defined in the Phase 2 migrations.

## 4. Embeddings and retrieval

- `knowledge_chunks.embedding` uses pgvector with a fixed dimension matching
  `OPENAI_EMBEDDING_DIMENSIONS` (the dimension is pinned in the migration; changing it requires a new
  migration).
- Index: HNSW (preferred) or IVFFlat on the embedding column, tuned when real data exists.
- Each chunk stores `content`, `token_count`, `chunk_index`, source metadata (URL, page title, file
  name), and a `metadata jsonb` column.
- Retrieval is always filtered by `chatbot_id`/`organization_id` before similarity ordering. Vector
  search must never cross tenant boundaries.
- Optional full-text search (`tsvector` + GIN) supports hybrid retrieval.

## 5. Row Level Security model

- RLS enabled and forced where appropriate on all tenant tables.
- Helper function `public.is_organization_member(org_id uuid, user_id uuid)` as
  `security definer` with `search_path` pinned, used by policies.
- Helper function `public.has_organization_role(org_id uuid, roles text[])` for write policies.
- Typical policy set per table:
  - `select`: caller is a member of the row's organization.
  - `insert`: caller is a member with a permitted role and `organization_id` matches.
  - `update` / `delete`: owner/admin roles as required by the resource.
- Platform admin access goes through server-side checks and the service role, not a permissive RLS
  policy based on user-editable data.
- Public widget access never queries these tables directly; it goes through the server API using a
  narrowly scoped service client.

RLS policies are tested with two organizations in the database test suite (Phase 2). The critical
acceptance test: Organization A cannot select, update or delete any private row of Organization B.

## 6. Indexing strategy

Baseline indexes (completed in migrations):

- Foreign keys used for tenant scoping: `(organization_id, created_at desc)` on high-volume tables.
- `organization_members (user_id)`, `(organization_id)`.
- `websites (organization_id)`, unique public widget identifier.
- `chatbots (organization_id, website_id)`, unique public widget ID where applicable.
- `knowledge_sources (chatbot_id, status)`, `knowledge_documents (source_id)`.
- `knowledge_chunks (document_id)`, `(organization_id)`, vector index.
- `conversations (chatbot_id, created_at desc)`, `messages (conversation_id, created_at)`.
- `usage_logs (organization_id, occurred_at)`, `(chatbot_id, occurred_at)`.
- Partial indexes for active records and status-based job lookups.

## 7. Data lifecycle

- Soft status fields (`active`, `suspended`, `archived`) exist where audit/history matters.
- Deleting an organization requires an explicit admin action and cascades tenant data; usage and
  audit records may be retained/archived according to policy.
- Knowledge source deletion removes documents and chunks; reprocessing creates a new generation.
- Conversations can be archived or purged according to retention settings.

## 8. Migration conventions

- Files: `supabase/migrations/<timestamp>_<description>.sql`, generated with the Supabase CLI.
- Forward-only in production; never edit an applied migration - add a new one.
- Every migration must be idempotent where practical and safe to run on an empty database.
- Seed data lives in `supabase/seed.sql` and never contains real secrets.
- Types for the app are generated from the database into `packages/database/types`.

## 9. Security assumptions

1. `auth.users` is managed by Supabase Auth; application data lives in `public`.
2. The anon key is public but powerless without RLS policies that allow it.
3. The service role key is available only to server environments.
4. `organization_id` on an inserted row is validated by both RLS and the application.
5. Storage buckets for knowledge files are private; access is via signed URLs after authorization.
6. Vector similarity search is tenant-filtered before ordering.

## 10. Open questions

- Retention policy for conversations and usage logs (product decision, Phase 9).
- Whether conversations need a signed public session token in addition to `visitor_ref`.
- HNSW parameters (`m`, `ef_construction`) are tuned once real traffic exists.

Resolved: platform admins use a dedicated `platform_admins` table (ADR-016); the embedding
dimension is pinned to 1536 in the migration and must match `OPENAI_EMBEDDING_DIMENSIONS`; the widget
identifier is per chatbot (ADR-012).
