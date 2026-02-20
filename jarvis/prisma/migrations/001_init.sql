-- Enable pgvector
CREATE EXTENSION IF NOT EXISTS vector;

ALTER TABLE memories ADD COLUMN IF NOT EXISTS embedding vector(1536);

CREATE INDEX IF NOT EXISTS memories_embedding_idx ON memories 
  USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

CREATE OR REPLACE FUNCTION search_memories(
  query_embedding vector(1536),
  user_id_param TEXT,
  match_count INT DEFAULT 8,
  category_filter TEXT DEFAULT NULL
) RETURNS TABLE(
  id TEXT, content TEXT, category TEXT, tags TEXT[], 
  similarity FLOAT, created_at TIMESTAMPTZ
) AS $$
BEGIN
  RETURN QUERY
  SELECT m.id, m.content, m.category::TEXT, m.tags,
    1 - (m.embedding <=> query_embedding) AS similarity,
    m.created_at
  FROM memories m
  WHERE m.user_id = user_id_param
    AND m.is_deleted = false
    AND (category_filter IS NULL OR m.category::TEXT = category_filter)
    AND m.embedding IS NOT NULL
  ORDER BY m.embedding <=> query_embedding
  LIMIT match_count;
END;
$$ LANGUAGE plpgsql;
