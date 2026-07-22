// pages/api/upload.js
// PDF upload → parse → chunk → batch-embed → store locally.

import formidable from 'formidable';
import fs         from 'fs';
import { parsePDF }        from '../../lib/pdfParser';
import { chunkDocument }   from '../../lib/chunker';
import { batchEmbedChunks } from '../../lib/embedder';
import { insertDocument, insertChunks } from '../../lib/localDB';

export const config = { api: { bodyParser: false } };

const MAX_FILE_SIZE = 50 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const userId = 'demo-user';

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  const send = (stage, message, data = {}) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify({ stage, message, ...data })}\n\n`);
  };

  try {
    send('upload', 'Receiving file…');
    const form = formidable({ maxFileSize: MAX_FILE_SIZE });
    const [, files] = await form.parse(req);

    const file = files.file?.[0];
    if (!file) { send('error', 'No file received.'); return res.end(); }

    const buffer   = fs.readFileSync(file.filepath);
    const fileName = file.originalFilename || 'document.pdf';
    fs.unlink(file.filepath, () => {});

    send('parsing', 'Extracting text from PDF…');
    const { pageTexts, numPages } = await parsePDF(buffer, fileName);

    send('chunking', `Chunking ${numPages} pages…`);
    const chunks = chunkDocument(pageTexts);

    // Insert document record
    const doc = insertDocument({
      user_id:     userId,
      file_name:   fileName,
      page_count:  numPages,
      chunk_count: chunks.length,
      file_size:   buffer.length,
    });

    send('embedding', `Embedding ${chunks.length} chunks…`, { chunkCount: chunks.length });
    const embeddedChunks = await batchEmbedChunks(chunks);

    send('storing', 'Storing embeddings locally…');
    const chunkRows = embeddedChunks.map(c => ({
      document_id: doc.id,
      user_id:     userId,
      text:        c.text,
      page_num:    c.pageNum,
      chunk_index: c.chunkIndex,
      token_count: c.tokenCount,
      text_hash:   c.textHash,
      embedding:   c.embedding,
    }));

    insertChunks(chunkRows);

    send('done', 'Document ready for chat!', {
      documentId: doc.id,
      fileName,
      pageCount:  numPages,
      chunkCount: chunks.length,
    });

  } catch (err) {
    console.error('[upload] error:', err);
    send('error', err.message || 'Upload failed.');
  } finally {
    if (!res.writableEnded) res.end();
  }
}
