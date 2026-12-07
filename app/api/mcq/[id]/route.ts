// GET /api/mcq/[id] — one test. Correct answers are hidden until it is submitted.
import { requireUserId } from '@/lib/auth';
import { handle, ok } from '@/lib/http';
import { getOwnedMcq } from '@/lib/owned';
import { mcqView } from '@/lib/views';

export async function GET(_request: Request, ctx: RouteContext<'/api/mcq/[id]'>) {
  return handle(async () => {
    const userId = await requireUserId();
    const { id } = await ctx.params;
    return ok(mcqView(await getOwnedMcq(id, userId)));
  });
}
