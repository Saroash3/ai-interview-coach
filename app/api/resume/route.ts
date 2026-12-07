// POST /api/resume — step 2: save the resume the user checked and corrected.
// GET  /api/resume — the user's latest saved resume (or null).
import { requireUserId } from '@/lib/auth';
import { connectDb } from '@/lib/db';
import { handle, ok, readJson } from '@/lib/http';
import { Resume } from '@/lib/models/Resume';
import { resumeSaveSchema } from '@/lib/schemas';

export async function POST(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    const input = resumeSaveSchema.parse(await readJson(request));
    await connectDb();
    const doc = await Resume.create({ userId, rawTextHash: input.rawTextHash, parsed: input.parsed });
    return ok({ id: String(doc._id) }, 201);
  });
}

export async function GET() {
  return handle(async () => {
    const userId = await requireUserId();
    await connectDb();
    const doc = await Resume.findOne({ userId }).sort({ createdAt: -1 }).lean<{ _id: unknown; parsed: unknown; createdAt: Date }>();
    return ok(doc ? { id: String(doc._id), parsed: doc.parsed, createdAt: doc.createdAt } : null);
  });
}
