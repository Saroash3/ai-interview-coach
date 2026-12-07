// POST /api/auth/signup — create an account and log in.
import { hashPassword, startSession } from '@/lib/auth';
import { connectDb } from '@/lib/db';
import { HttpError, handle, ok, readJson } from '@/lib/http';
import { User } from '@/lib/models/User';
import { signupSchema } from '@/lib/schemas';

export async function POST(request: Request) {
  return handle(async () => {
    const input = signupSchema.parse(await readJson(request));
    await connectDb();
    if (await User.exists({ email: input.email })) throw new HttpError(409, 'An account with this email already exists.');
    const user = await User.create({ name: input.name, email: input.email, passwordHash: await hashPassword(input.password) });
    await startSession(String(user._id));
    return ok({ ok: true }, 201);
  });
}
