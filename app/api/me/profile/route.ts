// PATCH /api/me/profile — change your display name.
import { z } from 'zod';
import { requireUserId } from '@/lib/auth';
import { connectDb } from '@/lib/db';
import { handle, ok, readJson } from '@/lib/http';
import { User } from '@/lib/models/User';

const profileSchema = z.object({ name: z.string().trim().min(2, 'Please enter your name').max(60) });

export async function PATCH(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    const { name } = profileSchema.parse(await readJson(request));
    await connectDb();
    await User.updateOne({ _id: userId }, { $set: { name } });
    return ok({ ok: true });
  });
}
