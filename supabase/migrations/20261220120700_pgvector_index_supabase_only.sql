-- =============================================================================
-- HW Chatbot - Phase 2
-- pgvector similarity index (Supabase / pgvector only)
--
-- Kept in a separate migration because local test harnesses (PGlite) do not
-- ship the pgvector extension. HNSW parameters are tuned once real traffic
-- exists; these are safe production defaults for 1536-dimension embeddings.
-- =============================================================================

create index if not exists knowledge_chunks_embedding_hnsw_idx
  on public.knowledge_chunks
  using hnsw (embedding extensions.vector_cosine_ops)
  with (m = 16, ef_construction = 64);
