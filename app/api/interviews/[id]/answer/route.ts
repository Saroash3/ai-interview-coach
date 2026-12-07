// POST /api/interviews/[id]/answer — save ONE answer, then grade it in the background.
// The answer is saved BEFORE any AI call, so it is never lost even if scoring fails.
import { requireUserId } from '@/lib/auth';
import { gradeInBackground } from '@/lib/grading';
import { HttpError, handle, ok, readJson } from '@/lib/http';
import { Interview } from '@/lib/models/Interview';
import { getOwnedInterview } from '@/lib/owned';
import { checkAiRateLimit } from '@/lib/rateLimit';
import { answerSchema } from '@/lib/schemas';
import { isEmptyAnswer } from '@/lib/scoring';

// AI calls can take a while (model fallback + retries); allow up to 5 minutes on Vercel.
export const maxDuration = 300;

export async function POST(request: Request, ctx: RouteContext<'/api/interviews/[id]/answer'>) {
  return handle(async () => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const input = answerSchema.parse(await readJson(request));
    const iv = await getOwnedInterview(id, userId);
    if (iv.status === 'completed') throw new HttpError(409, 'This interview is already finished.');
    const q = iv.questions.find((x: { id: string }) => x.id === input.questionId);
    if (!q) throw new HttpError(404, 'Question not found.');
    if (q.gradingStatus !== 'not_answered') throw new HttpError(409, 'This question was already answered.');

    if (!isEmptyAnswer(input.answer)) checkAiRateLimit(userId);

    // Only update if it is still unanswered (protects against double clicks).
    const res = await Interview.updateOne(
      { _id: id, questions: { $elemMatch: { id: input.questionId, gradingStatus: 'not_answered' } } },
      {
        $set: {
          status: 'in_progress',
          'questions.$.answer': input.answer.trim(),
          'questions.$.answeredAt': new Date(),
          'questions.$.gradingStatus': 'queued',
          'questions.$.gradingQueuedAt': new Date(),
        },
      },
    );
    if (res.modifiedCount === 1) gradeInBackground(id, input.questionId);
    return ok({ saved: true });
  });
}
