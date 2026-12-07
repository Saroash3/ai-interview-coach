// ============================================================
// lib/pdf.ts
// Turns an uploaded PDF resume into plain text, on the server.
// The text is only kept in memory for this request; we never save or log it.
// ============================================================

import { extractText, getDocumentProxy } from 'unpdf';

export const MAX_PDF_BYTES = 2 * 1024 * 1024; // 2 MB is plenty for a resume

export async function pdfToText(bytes: ArrayBuffer): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const { text } = await extractText(pdf, { mergePages: true });
  // Tidy up spacing so the AI gets clean text.
  return String(text)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
