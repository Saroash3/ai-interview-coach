// POST /api/interviews/[id]/finish — end the interview (button or timer ran out).
// Unanswered questions score 0. The result appears once every answer is graded.
import { requireUserId } from '@/lib/auth';
import { finalizeIfReady, zeroGrading } from '@/lib/grading';
import { handle, ok } from '@/lib/http';
import { Interview } from '@/lib/models/Interview';
import { getOwnedInterview } from '@/lib/owned';

export async function POST(_request: Request, ctx: RouteContext<'/api/interviews/[id]/finish'>) {
  return handle(async () => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const iv = await getOwnedInterview(id, userId);
    if (iv.status !== 'completed') {
      for (const q of iv.questions) {
        if (q.gradingStatus !== 'not_answered') continue;
        await Interview.updateOne(
          { _id: id, questions: { $elemMatch: { id: q.id, gradingStatus: 'not_answered' } } },
          { $set: { 'questions.$.answer': '', 'questions.$.gradingStatus': 'done', 'questions.$.score': 0, 'questions.$.grading': zeroGrading(q.rubric) } },
        );
      }
      await Interview.updateOne({ _id: id }, { $set: { status: 'completed', completedAt: new Date() } });
    }
    await finalizeIfReady(id);
    return ok({ ok: true });
  });
}
