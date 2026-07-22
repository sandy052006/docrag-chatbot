// lib/claudeRAG.js — NOW USES GROQ (free, no credit card, llama-3.3-70b)
// Groq: 14,400 free requests/day, 30 req/min — more than enough.
// Sign up: console.groq.com

import Groq from 'groq-sdk';

const MODEL          = 'llama-3.3-70b-versatile';
const MAX_TOKENS     = 1024;
const MAX_CONTEXT_CHARS = 150000;

let groq = null;
function getGroq() {
  if (!groq) groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  return groq;
}

function buildContext(chunks) {
  let context = '';
  for (const chunk of chunks) {
    const section = `[Source: ${chunk.fileName}, Page ${chunk.pageNum}]\n${chunk.text}\n\n`;
    if ((context + section).length > MAX_CONTEXT_CHARS) break;
    context += section;
  }
  return context.trim();
}

/**
 * Stream a Groq/Llama response via SSE to the Next.js response object.
 * SSE events: {type:'token',content}, {type:'sources',sources}, {type:'done'}
 */
export async function streamRAGResponse(query, chunks, res) {
  const context = buildContext(chunks);

  const systemPrompt =
    'You are a precise document assistant. Answer using ONLY the document context below. ' +
    'If the answer is not in the context, say "I couldn\'t find that in the document." ' +
    'Be concise and mention which page your answer comes from.\n\n' +
    '===== DOCUMENT CONTEXT =====\n' + context + '\n===========================';

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  const send = (data) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const stream = await getGroq().chat.completions.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      stream: true,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: query },
      ],
    });

    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content || '';
      if (text) send({ type: 'token', content: text });
    }

    const sources = chunks.map(c => ({
      fileName:   c.fileName,
      pageNum:    c.pageNum,
      chunkIndex: c.chunkIndex,
      similarity: c.similarity,
      preview:    c.text.slice(0, 120) + (c.text.length > 120 ? '…' : ''),
    }));

    send({ type: 'sources', sources });
    send({ type: 'done' });

  } catch (err) {
    send({ type: 'error', message: err.message || 'Groq API error' });
  } finally {
    if (!res.writableEnded) res.end();
  }
}
