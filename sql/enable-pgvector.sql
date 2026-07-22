-- ============================================================
-- Finlatics RAG Chatbot — Supabase Schema
-- Embeddings: Jina AI jina-embeddings-v3 → 1024 dimensions
-- Run this entire file in: Supabase Dashboard → SQL Editor
-- ============================================================

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS documents (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     TEXT NOT NULL,
  file_name   TEXT NOT NULL,
  page_count  INT  DEFAULT 0,
  chunk_count INT  DEFAULT 0,
  file_size   INT  DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- 1024 dims for Jina AI jina-embeddings-v3
CREATE TABLE IF NOT EXISTS chunks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id   UUID REFERENCES documents(id) ON DELETE CASCADE,
  user_id       TEXT NOT NULL,
  text          TEXT NOT NULL,
  page_num      INT  NOT NULL DEFAULT 1,
  chunk_index   INT  NOT NULL DEFAULT 0,
  token_count   INT  DEFAULT 0,
  text_hash     TEXT,
  embedding     vector(1024),
  created_at    TIMESTAMPTZ DEFAULT now()
);

-- IVFFLAT index for fast cosine similarity (<200ms)
CREATE INDEX IF NOT EXISTS chunks_embedding_idx
  ON chunks USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

CREATE INDEX IF NOT EXISTS chunks_text_hash_idx   ON chunks(text_hash);
CREATE INDEX IF NOT EXISTS documents_user_id_idx  ON documents(user_id);
CREATE INDEX IF NOT EXISTS chunks_user_id_idx     ON chunks(user_id);
CREATE INDEX IF NOT EXISTS chunks_document_id_idx ON chunks(document_id);

-- RPC function for cosine similarity search
CREATE OR REPLACE FUNCTION match_chunks(
  query_embedding  vector(1024),
  match_count      INT DEFAULT 5,
  filter_doc_id    UUID DEFAULT NULL,
  filter_user_id   TEXT DEFAULT NULL
)
RETURNS TABLE (
  id            UUID,
  document_id   UUID,
  text          TEXT,
  page_num      INT,
  chunk_index   INT,
  file_name     TEXT,
  similarity    FLOAT
)
LANGUAGE plpgsql AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id, c.document_id, c.text, c.page_num, c.chunk_index, d.file_name,
    1 - (c.embedding <=> query_embedding) AS similarity
  FROM chunks c
  JOIN documents d ON d.id = c.document_id
  WHERE
    (filter_doc_id  IS NULL OR c.document_id = filter_doc_id)
    AND
    (filter_user_id IS NULL OR c.user_id     = filter_user_id)
  ORDER BY c.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
