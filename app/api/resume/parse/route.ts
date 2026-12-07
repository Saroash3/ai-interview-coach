// POST /api/resume/parse — step 1 of saving a resume.
// Accepts a PDF upload (form field "file") or pasted text (JSON { text }).
// Returns the structured resume for the user to check, plus a fingerprint (hash) of the text.
// Nothing is saved here, and the resume text is never logged.
import { createHash } from 'node:crypto';
import { parseResume } from '@/lib/ai';
import { requireUserId } from '@/lib/auth';
import { HttpError, handle, ok, readJson } from '@/lib/http';
import { MAX_PDF_BYTES, pdfToText } from '@/lib/pdf';
import { checkAiRateLimit } from '@/lib/rateLimit';
import { resumeTextSchema } from '@/lib/schemas';

// AI calls can take a while (model fallback + retries); allow up to 5 minutes on Vercel.
export const maxDuration = 300;

export async function POST(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    let text: string;

    if ((request.headers.get('content-type') ?? '').includes('multipart/form-data')) {
      const form = await request.formData();
      const file = form.get('file');
      if (!(file instanceof File)) throw new HttpError(400, 'Please choose a PDF file.');
      if (file.type !== 'application/pdf') throw new HttpError(400, 'Only PDF files are supported. You can also paste the text.');
      if (file.size > MAX_PDF_BYTES) throw new HttpError(400, 'The PDF is too big (max 2 MB).');
      try {
        text = await pdfToText(await file.arrayBuffer());
      } catch {
        throw new HttpError(400, 'We could not read this PDF. Please paste the text instead.');
      }
      if (text.length < 50) throw new HttpError(400, 'We found almost no text in this PDF (is it a scanned image?). Please paste the text instead.');
    } else {
      text = resumeTextSchema.parse(await readJson(request)).text;
    }

    text = resumeTextSchema.parse({ text: text.slice(0, 20000) }).text;
    checkAiRateLimit(userId);
    const parsed = await parseResume(text);
    const rawTextHash = createHash('sha256').update(text).digest('hex');
    return ok({ parsed, rawTextHash });
  });
}
