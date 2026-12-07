// POST /api/auth/logout — remove the session cookie.
import { endSession } from '@/lib/auth';
import { handle, ok } from '@/lib/http';

export async function POST() {
  return handle(async () => {
    await endSession();
    return ok({ ok: true });
  });
}
