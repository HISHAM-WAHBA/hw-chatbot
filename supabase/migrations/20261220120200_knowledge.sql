-- =============================================================================
-- HW Chatbot - Phase 2
-- Knowledge base: sources, documents, chunks (pgvector)
-- =============================================================================

create schema if not exists extensions;
create extension if not exists vector with schema extensions;

create table public.knowledge_sources (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  chatbot_id uuid not null,
  type text not null check (type in ('url', 'sitemap', 'pdf', 'txt', 'text', 'faq')),
  name text not null check (char_length(name) between 1 and 200),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'ready', 'failed', 'archived')),
  source_url text,
  storage_path text,
  raw_content text,
  faq_pairs jsonb not null default '[]'::jsonb check (jsonb_typeof(faq_pairs) = 'array'),
  error_message text,
  metadata jsonb not null default '{}'::jsonb,
  document_count integer not null default 0 check (document_count >= 0),
  chunk_count integer not null default 0 check (chunk_count >= 0),
  last_processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, organization_id),
  foreign key (chatbot_id, organization_id)
    references public.chatbots (id, organization_id) on delete cascade,
  check (
    (type in ('url', 'sitemap') and source_url is not null)
    or (type in ('pdf', 'txt') and storage_path is not null)
    or (type = 'text' and raw_content is not null)
    or type = 'faq'
  )
);

create index knowledge_sources_chatbot_status_idx
  on public.knowledge_sources (chatbot_id, status);
create index knowledge_sources_organization_id_idx
  on public.knowledge_sources (organization_id);

create trigger knowledge_sources_set_updated_at
  before update on public.knowledge_sources
  for each row execute function public.set_updated_at();

create table public.knowledge_documents (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  source_id uuid not null,
  title text,
  source_url text,
  content text not null,
  -- Hash of normalized content, used to skip duplicate documents.
  content_hash text not null,
  token_count integer check (token_count is null or token_count >= 0),
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (source_id, content_hash),
  foreign key (source_id, organization_id)
    references public.knowledge_sources (id, organization_id) on delete cascade
);

create index knowledge_documents_source_id_idx on public.knowledge_documents (source_id);

create table public.knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  -- Denormalized for tenant-scoped, chatbot-scoped vector search.
  chatbot_id uuid not null,
  document_id uuid not null,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null,
  token_count integer check (token_count is null or token_count >= 0),
  -- Dimension must match OPENAI_EMBEDDING_DIMENSIONS. Changing it requires a new
  -- migration that rebuilds this column and its index.
  embedding extensions.vector(1536),
  metadata jsonb not null default '{}'::jsonb,
  content_tsv tsvector generated always as (to_tsvector('simple', content)) stored,
  created_at timestamptz not null default now(),
  unique (id, organization_id),
  unique (document_id, chunk_index),
  foreign key (document_id, organization_id)
    references public.knowledge_documents (id, organization_id) on delete cascade,
  foreign key (chatbot_id, organization_id)
    references public.chatbots (id, organization_id) on delete cascade
);

create index knowledge_chunks_chatbot_id_idx on public.knowledge_chunks (chatbot_id);
create index knowledge_chunks_document_id_idx on public.knowledge_chunks (document_id);
create index knowledge_chunks_content_tsv_idx
  on public.knowledge_chunks using gin (content_tsv);
