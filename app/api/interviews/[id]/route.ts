// GET /api/interviews/[id] — one interview (the rubric stays hidden until it is finished).
import { requireUserId } from '@/lib/auth';
import { markStuckAsFailed } from '@/lib/grading';
import { handle, ok } from '@/lib/http';
import { getOwnedInterview } from '@/lib/owned';
import { interviewView } from '@/lib/views';

export async function GET(_request: Request, ctx: RouteContext<'/api/interviews/[id]'>) {
  return handle(async () => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    let iv = await getOwnedInterview(id, userId);
    if (iv.status === 'completed' && (await markStuckAsFailed(id, iv.questions))) {
      iv = await getOwnedInterview(id, userId);
    }
    return ok(interviewView(iv));
  });
}
