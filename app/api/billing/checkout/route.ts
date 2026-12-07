// POST /api/billing/checkout — FAKE checkout for the demo.
// No card details are collected or sent anywhere; it only flips the user's `plan`.
import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { connectDb } from '@/lib/db';
import { HttpError, handle, ok, readJson } from '@/lib/http';
import { User } from '@/lib/models/User';

const checkoutSchema = z.object({ plan: z.enum(['free', 'pro']) });

export async function POST(request: Request) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) throw new HttpError(401, 'Please log in first.');
    const { plan } = checkoutSchema.parse(await readJson(request));
    // Admin accounts always have Pro; there is nothing to buy or cancel.
    if (user.role === 'admin') return ok({ plan: 'pro' });
    await connectDb();
    await User.updateOne({ _id: user.id }, { $set: { plan } });
    return ok({ plan });
  });
}
