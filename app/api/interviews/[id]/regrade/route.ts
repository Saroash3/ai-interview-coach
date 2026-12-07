// POST /api/interviews/[id]/regrade — "Retry scoring" for an answer whose scoring failed.
import { requireUserId } from '@/lib/auth';
import { gradeInBackground } from '@/lib/grading';
import { HttpError, handle, ok, readJson } from '@/lib/http';
import { Interview } from '@/lib/models/Interview';
import { getOwnedInterview } from '@/lib/owned';
import { checkAiRateLimit } from '@/lib/rateLimit';
import { regradeSchema } from '@/lib/schemas';

// AI calls can take a while (model fallback + retries); allow up to 5 minutes on Vercel.
export const maxDuration = 300;

export async function POST(request: Request, ctx: RouteContext<'/api/interviews/[id]/regrade'>) {
  return handle(async () => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const { questionId } = regradeSchema.parse(await readJson(request));
    await getOwnedInterview(id, userId);
    checkAiRateLimit(userId);
    const res = await Interview.updateOne(
      { _id: id, questions: { $elemMatch: { id: questionId, gradingStatus: 'failed' } } },
      { $set: { 'questions.$.gradingStatus': 'queued', 'questions.$.gradingQueuedAt': new Date(), 'questions.$.gradingError': '' } },
    );
    if (res.modifiedCount !== 1) throw new HttpError(409, 'This answer is not waiting for a retry.');
    gradeInBackground(id, questionId);
    return ok({ queued: true });
  });
}
