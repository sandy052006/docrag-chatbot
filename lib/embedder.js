// lib/embedder.js — USES JINA AI embeddings (free, 1M tokens/day)
// Model: jina-embeddings-v3 → 1024 dimensions
// Sign up: jina.ai → "Get API key free"

import crypto from 'crypto';
import https  from 'https';

const JINA_MODEL  = 'jina-embeddings-v3';
const DIMENSION   = 1024;
const BATCH_SIZE  = 100;

function jinaRequest(body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const req  = https.request({
      hostname: 'api.jina.ai',
      path:     '/v1/embeddings',
      method:   'POST',
      headers: {
        'Content-Type':   'application/json',
        'Authorization':  `Bearer ${process.env.JINA_API_KEY}`,
        'Content-Length': Buffer.byteLength(data),
      },
    }, (res) => {
      let buf = '';
      res.on('data', c => buf += c);
      res.on('end', () => {
        try { resolve(JSON.parse(buf)); }
        catch { reject(new Error(`Jina parse error: ${buf.slice(0, 200)}`)); }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

export function hashText(text) {
  return crypto.createHash('sha256').update(text.trim()).digest('hex');
}

/**
 * Embed a single query string using Jina AI.
 * Returns: number[] (1024-dim vector)
 */
export async function embedQuery(queryText) {
  const json = await jinaRequest({
    input: [{ text: queryText.trim().slice(0, 8000) }],
    model: JINA_MODEL,
    task:  'retrieval.query',
  });
  if (!json.data) throw new Error(`Jina embed query failed: ${JSON.stringify(json)}`);
  return json.data[0].embedding;
}

/**
 * Batch-embed chunks using Jina AI with local SHA-256 dedup caching.
 */
export async function batchEmbedChunks(chunks) {
  const { checkExistingHashes } = await import('./localDB.js');

  const withHashes = chunks.map(c => ({ ...c, textHash: hashText(c.text) }));
  const allHashes  = withHashes.map(c => c.textHash);

  // Check local cache
  const cacheMap  = checkExistingHashes(allHashes);
  const needEmbed = withHashes.filter(c => !cacheMap[c.textHash]);

  if (needEmbed.length > 0) {
    for (let i = 0; i < needEmbed.length; i += BATCH_SIZE) {
      const batch = needEmbed.slice(i, i + BATCH_SIZE);
      const json  = await jinaRequest({
        input: batch.map(c => ({ text: c.text.trim().slice(0, 8000) })),
        model: JINA_MODEL,
        task:  'retrieval.passage',
      });
      if (!json.data) throw new Error(`Jina batch embed failed: ${JSON.stringify(json)}`);
      for (let j = 0; j < batch.length; j++) {
        cacheMap[batch[j].textHash] = json.data[j].embedding;
      }
    }
  }

  return withHashes.map(c => ({ ...c, embedding: cacheMap[c.textHash] }));
}

