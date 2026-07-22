// lib/pdfParser.js
// Extracts text from PDF buffer, page by page.
// Gap fix: handles corrupted PDFs, validates file size, returns per-page text.

import pdfParse from 'pdf-parse';

const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

/**
 * Parse a PDF buffer and return per-page text.
 * @param {Buffer} buffer — raw PDF file buffer
 * @param {string} fileName — for error messages
 * @returns {{ pageTexts: string[], numPages: number, totalText: string }}
 */
export async function parsePDF(buffer, fileName = 'document.pdf') {
  // Validate file size
  if (buffer.length > MAX_FILE_SIZE_BYTES) {
    throw new Error(
      `File "${fileName}" is too large (${(buffer.length / 1024 / 1024).toFixed(1)} MB). Maximum allowed: 50 MB.`
    );
  }

  // Validate PDF magic bytes
  const magic = buffer.slice(0, 4).toString('ascii');
  if (magic !== '%PDF') {
    throw new Error(`File "${fileName}" does not appear to be a valid PDF.`);
  }

  let result;
  try {
    // pdf-parse options: render each page separately
    const pageTexts = [];

    const options = {
      // Called once per page — collect text per page
      pagerender: async (pageData) => {
        const textContent = await pageData.getTextContent();
        const pageStr = textContent.items
          .map(item => item.str)
          .join(' ')
          .replace(/\s+/g, ' ')
          .trim();
        pageTexts.push(pageStr);
        return pageStr;
      },
    };

    result = await pdfParse(buffer, options);

    // Fallback: if pagerender didn't populate (some PDFs), split total text
    if (pageTexts.length === 0 && result.text) {
      // Split by form-feed character (\f) which pdf-parse uses as page break
      const pages = result.text.split('\f').map(p => p.trim()).filter(Boolean);
      pageTexts.push(...pages);
    }

    // Guard: at least one page of text
    if (pageTexts.length === 0 || pageTexts.every(p => !p.trim())) {
      throw new Error(
        `No extractable text found in "${fileName}". The PDF may be scanned/image-based. ` +
        'Please use a text-based PDF or run OCR first.'
      );
    }

    return {
      pageTexts,
      numPages:  result.numpages || pageTexts.length,
      totalText: result.text || pageTexts.join('\n'),
    };

  } catch (err) {
    if (err.message.includes('No extractable') || err.message.includes('too large') || err.message.includes('valid PDF')) {
      throw err; // re-throw our own errors
    }
    throw new Error(
      `Failed to parse PDF "${fileName}": ${err.message}. The file may be corrupted or password-protected.`
    );
  }
}
