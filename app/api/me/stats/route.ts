// GET /api/me/stats — dashboard numbers for the logged-in user.
import { requireUserId } from '@/lib/auth';
import { handle, ok } from '@/lib/http';
import { getStats } from '@/lib/stats';

export async function GET() {
  return handle(async () => ok(await getStats(await requireUserId())));
}
