// POST /api/interviews/[id]/start — the user pressed "Start": mark it in progress.
import { requireUserId } from '@/lib/auth';
import { HttpError, handle, ok } from '@/lib/http';
import { Interview } from '@/lib/models/Interview';
import { getOwnedInterview } from '@/lib/owned';

export async function POST(_request: Request, ctx: RouteContext<'/api/interviews/[id]/start'>) {
  return handle(async () => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    const iv = await getOwnedInterview(id, userId);
    if (iv.status === 'completed') throw new HttpError(409, 'This interview is already finished.');
    await Interview.updateOne({ _id: id, status: 'scheduled' }, { $set: { status: 'in_progress' } });
    return ok({ ok: true });
  });
}
