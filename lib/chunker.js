// lib/chunker.js
// Fixed-size chunking with sentence-boundary awareness and token overlap.
// Gap fix: No mid-sentence splits. Handles orphan chunks. Works per-page.

// Approximate word-to-token ratio for English text
const WORDS_PER_TOKEN = 0.75; // ~1.33 tokens per word

const CHUNK_SIZE_TOKENS = 500;  // target chunk size
const OVERLAP_TOKENS    = 75;   // overlap between consecutive chunks

const CHUNK_SIZE_WORDS  = Math.floor(CHUNK_SIZE_TOKENS * WORDS_PER_TOKEN); // ~375 words
const OVERLAP_WORDS     = Math.floor(OVERLAP_TOKENS    * WORDS_PER_TOKEN); // ~56 words

/**
 * Split text into sentences (rough but effective heuristic).
 * Keeps delimiters attached to sentences.
 */
function splitSentences(text) {
  // Split on sentence-ending punctuation followed by whitespace and uppercase
  const raw = text
    .replace(/\n{2,}/g, ' __PARA__ ') // preserve paragraph breaks
    .split(/(?<=[.!?])\s+(?=[A-Z"'])/)
    .flatMap(s => s.split('__PARA__'))
    .map(s => s.trim())
    .filter(Boolean);
  return raw;
}

/**
 * Count approximate tokens for a string.
 */
export function countTokens(text) {
  return Math.ceil(text.trim().split(/\s+/).length / WORDS_PER_TOKEN);
}

/**
 * Chunk a single page's text into fixed-size overlapping chunks.
 * Returns: Array of { text, chunkIndex, pageNum, tokenCount }
 */
export function chunkPage(pageText, pageNum, startChunkIndex = 0) {
  const sentences = splitSentences(pageText);
  const chunks = [];
  let buffer   = [];
  let wordCount = 0;
  let chunkIndex = startChunkIndex;

  for (let i = 0; i < sentences.length; i++) {
    const words = sentences[i].split(/\s+/);
    buffer.push(sentences[i]);
    wordCount += words.length;

    if (wordCount >= CHUNK_SIZE_WORDS || i === sentences.length - 1) {
      const chunkText = buffer.join(' ').trim();

      if (chunkText.length > 20) { // skip tiny orphan chunks
        chunks.push({
          text:       chunkText,
          chunkIndex: chunkIndex++,
          pageNum,
          tokenCount: countTokens(chunkText),
        });
      }

      // Overlap: keep last OVERLAP_WORDS words for the next chunk
      const allWords   = buffer.join(' ').split(/\s+/);
      const overlapWords = allWords.slice(-OVERLAP_WORDS);
      buffer    = [overlapWords.join(' ')];
      wordCount = overlapWords.length;
    }
  }

  return chunks;
}

/**
 * Chunk all pages of a document.
 * pageTexts: string[] — one string per page
 * Returns: flat array of chunk objects with page attribution
 */
export function chunkDocument(pageTexts) {
  const allChunks = [];
  let chunkIndex  = 0;

  for (let p = 0; p < pageTexts.length; p++) {
    const pageNum    = p + 1;
    const pageText   = (pageTexts[p] || '').trim();
    if (!pageText) continue;

    const pageChunks = chunkPage(pageText, pageNum, chunkIndex);
    allChunks.push(...pageChunks);
    chunkIndex += pageChunks.length;
  }

  return allChunks;
}
