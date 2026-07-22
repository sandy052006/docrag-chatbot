// lib/localDB.js
// Local file-based database — replaces Supabase for development.
// Stores documents + chunks as JSON files in /data directory.
// Uses pure JS cosine similarity instead of pgvector.

import fs   from 'fs';
import path from 'path';

const DATA_DIR    = process.env.VERCEL ? '/tmp/docrag' : path.join(process.cwd(), 'data');
const DOCS_FILE   = path.join(DATA_DIR, 'documents.json');
const CHUNKS_FILE = path.join(DATA_DIR, 'chunks.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function readJSON(file) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch { return []; }
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

function uuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

// ─── Documents ───────────────────────────────────────────────────────────────

export function insertDocument({ user_id, file_name, page_count, chunk_count, file_size }) {
  const docs = readJSON(DOCS_FILE);
  const doc  = { id: uuid(), user_id, file_name, page_count, chunk_count, file_size, created_at: new Date().toISOString() };
  docs.push(doc);
  writeJSON(DOCS_FILE, docs);
  return doc;
}

export function getDocuments(user_id) {
  return readJSON(DOCS_FILE)
    .filter(d => d.user_id === user_id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export function deleteDocument(id, user_id) {
  const docs   = readJSON(DOCS_FILE).filter(d => !(d.id === id && d.user_id === user_id));
  const chunks = readJSON(CHUNKS_FILE).filter(c => c.document_id !== id);
  writeJSON(DOCS_FILE, docs);
  writeJSON(CHUNKS_FILE, chunks);
}

// ─── Chunks ──────────────────────────────────────────────────────────────────

export function insertChunks(chunkRows) {
  const chunks = readJSON(CHUNKS_FILE);
  const newChunks = chunkRows.map(c => ({ id: uuid(), ...c, created_at: new Date().toISOString() }));
  chunks.push(...newChunks);
  writeJSON(CHUNKS_FILE, chunks);
}

export function checkExistingHashes(hashes) {
  const chunks = readJSON(CHUNKS_FILE);
  const cacheMap = {};
  for (const c of chunks) {
    if (hashes.includes(c.text_hash) && c.embedding) {
      cacheMap[c.text_hash] = c.embedding;
    }
  }
  return cacheMap;
}

// ─── Vector Search (pure JS cosine similarity) ───────────────────────────────

function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na  += a[i] * a[i];
    nb  += b[i] * b[i];
  }
  return dot / (Math.sqrt(na) * Math.sqrt(nb) + 1e-10);
}

export function searchSimilarChunks(queryEmbedding, documentId, userId, topK = 5) {
  const docs   = readJSON(DOCS_FILE);
  const chunks = readJSON(CHUNKS_FILE);

  const filtered = chunks.filter(c => {
    if (userId && c.user_id !== userId) return false;
    if (documentId && c.document_id !== documentId) return false;
    return c.embedding && c.embedding.length > 0;
  });

  const scored = filtered.map(c => ({
    ...c,
    similarity: cosine(queryEmbedding, c.embedding),
  }));

  scored.sort((a, b) => b.similarity - a.similarity);

  const top = scored.slice(0, topK);

  // Attach file_name from documents
  const docMap = {};
  for (const d of docs) docMap[d.id] = d.file_name;

  return top.map(c => ({
    id:         c.id,
    documentId: c.document_id,
    text:       c.text,
    pageNum:    c.page_num,
    chunkIndex: c.chunk_index,
    fileName:   docMap[c.document_id] || 'Unknown',
    similarity: c.similarity,
  }));
}
