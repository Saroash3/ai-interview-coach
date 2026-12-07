// POST /api/mcq/[id]/submit — mark the test on the server and reveal the answers.
import { requireUserId } from '@/lib/auth';
import { HttpError, handle, ok, readJson } from '@/lib/http';
import { McqTest } from '@/lib/models/McqTest';
import { getOwnedMcq } from '@/lib/owned';
import { mcqSubmitSchema } from '@/lib/schemas';
import { mcqScore } from '@/lib/scoring';
import { mcqView } from '@/lib/views';

export async function POST(request: Request, ctx: RouteContext<'/api/mcq/[id]/submit'>) {
  return handle(async () => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const { answers } = mcqSubmitSchema.parse(await readJson(request));
    const test = await getOwnedMcq(id, userId);
    if (test.status === 'submitted') throw new HttpError(409, 'This test was already submitted.');

    const questions = test.questions.map((q: { correctIndex: number; topic: string }, i: number) => ({
      ...q,
      chosenIndex: answers[i] ?? null, // missing = skipped
    }));
    const result = mcqScore(questions);
    await McqTest.updateOne(
      { _id: id, status: 'in_progress' },
      { $set: { questions, score: result.score, topicScores: result.topicScores, status: 'submitted', submittedAt: new Date() } },
    );
    return ok(mcqView(await getOwnedMcq(id, userId)));
  });
}
