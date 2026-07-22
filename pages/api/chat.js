// pages/api/chat.js
// Query → embed → local vector search → Groq streaming with source citations.

import { embedQuery }        from '../../lib/embedder';
import { searchSimilarChunks } from '../../lib/localDB';
import { streamRAGResponse } from '../../lib/claudeRAG';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const userId = 'demo-user';
  const { query, documentId } = req.body || {};

  if (!query?.trim())  return res.status(400).json({ error: 'Query is required.' });
  if (!documentId)     return res.status(400).json({ error: 'documentId is required.' });

  try {
    // 1. Embed the query
    const queryEmbedding = await embedQuery(query);

    // 2. Local cosine similarity search — top 5 chunks
    const chunks = searchSimilarChunks(queryEmbedding, documentId, userId, 5);

    if (chunks.length === 0) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.flushHeaders();
      res.write(`data: ${JSON.stringify({ type: 'token', content: 'I could not find relevant content in this document for your query.' })}\n\n`);
      res.write(`data: ${JSON.stringify({ type: 'sources', sources: [] })}\n\n`);
      res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
      return res.end();
    }

    // 3. Stream Groq response with context
    await streamRAGResponse(query, chunks, res);

  } catch (err) {
    console.error('[chat] error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message });
    } else if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify({ type: 'error', message: err.message })}\n\n`);
      res.end();
    }
  }
}
