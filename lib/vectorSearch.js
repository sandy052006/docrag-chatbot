// lib/vectorSearch.js
// Cosine similarity search using Supabase pgvector RPC.
// Gap fix: returns metadata (page_num, file_name, similarity).
// Deduplicates: if same page appears multiple times, keeps highest similarity.

import { getSupabaseAdmin } from './db.js';

/**
 * Search for top-K chunks most similar to the query embedding.
 *
 * @param {number[]} queryEmbedding — 1536-dim vector from embedQuery()
 * @param {string}   documentId    — filter to a specific document (UUID)
 * @param {string}   userId        — REQUIRED: user isolation
 * @param {number}   topK          — how many results to return (default 5)
 * @returns Array of { id, document_id, text, page_num, chunk_index, file_name, similarity }
 */
export async function searchChunks(queryEmbedding, documentId, userId, topK = 5) {
  if (!userId) throw new Error('userId is required for vector search (security)');

  const supabase = getSupabaseAdmin();

  // Fetch more than topK so we can deduplicate across pages
  const fetchCount = topK * 3;

  const { data, error } = await supabase.rpc('match_chunks', {
    query_embedding: queryEmbedding,
    match_count:     fetchCount,
    filter_doc_id:   documentId || null,
    filter_user_id:  userId,
  });

  if (error) {
    throw new Error(`Vector search failed: ${error.message}`);
  }

  if (!data || data.length === 0) return [];

  // Deduplicate: if same page_num from same document appears multiple times,
  // keep only the one with highest similarity score
  const seen    = new Set();
  const deduped = [];

  for (const row of data) {
    const key = `${row.document_id}::page::${row.page_num}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push({
        id:          row.id,
        documentId:  row.document_id,
        text:        row.text,
        pageNum:     row.page_num,
        chunkIndex:  row.chunk_index,
        fileName:    row.file_name,
        similarity:  parseFloat(row.similarity.toFixed(4)),
      });
    }
    if (deduped.length >= topK) break;
  }

  return deduped;
}
