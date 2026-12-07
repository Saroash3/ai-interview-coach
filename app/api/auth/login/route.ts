// POST /api/auth/login — check email + password and start a session.
import { startSession, verifyPassword } from '@/lib/auth';
import { connectDb } from '@/lib/db';
import { HttpError, handle, ok, readJson } from '@/lib/http';
import { User } from '@/lib/models/User';
import { loginSchema } from '@/lib/schemas';

export async function POST(request: Request) {
  return handle(async () => {
    const input = loginSchema.parse(await readJson(request));
    await connectDb();
    const user = await User.findOne({ email: input.email }).lean<{ _id: unknown; passwordHash: string }>();
    // Same message for "no such user" and "wrong password", so emails cannot be guessed.
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new HttpError(401, 'Email or password is incorrect.');
    }
    await startSession(String(user._id));
    return ok({ ok: true });
  });
}
