// POST /api/mcq — create a multiple-choice test (domain topics only, never the resume).
// GET  /api/mcq — the user's tests, newest first.
import { generateMcq } from '@/lib/ai';
import { requireUserId } from '@/lib/auth';
import { connectDb } from '@/lib/db';
import { handle, ok, readJson } from '@/lib/http';
import { McqTest } from '@/lib/models/McqTest';
import { checkAiRateLimit } from '@/lib/rateLimit';
import { mcqCreateSchema } from '@/lib/schemas';

// AI calls can take a while (model fallback + retries); allow up to 5 minutes on Vercel.
export const maxDuration = 300;

export async function POST(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    const input = mcqCreateSchema.parse(await readJson(request));
    checkAiRateLimit(userId);
    const questions = await generateMcq({ domain: input.domain, seniority: input.seniority, difficulty: input.difficulty, count: input.questionCount });
    await connectDb();
    const doc = await McqTest.create({
      userId,
      ...input,
      questionCount: questions.length,
      // The AI calls the question text "question"; we store it as "text".
      questions: questions.map((q) => ({ text: q.question, options: q.options, correctIndex: q.correctIndex, explanation: q.explanation, topic: q.topic })),
    });
    return ok({ id: String(doc._id) }, 201);
  });
}

export async function GET() {
  return handle(async () => {
    const userId = await requireUserId();
    await connectDb();
    const list = await McqTest.find({ userId }).sort({ createdAt: -1 }).limit(100).select('-questions').lean();
    return ok(
      list.map((t: Record<string, unknown>) => ({
        id: String(t._id), domain: t.domain, seniority: t.seniority, difficulty: t.difficulty,
        questionCount: t.questionCount, status: t.status, score: t.score ?? null, createdAt: t.createdAt,
      })),
    );
  });
}
