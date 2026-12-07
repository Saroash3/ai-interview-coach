// POST /api/feedback — add a user-testing note (team members only).
// GET  /api/feedback — list the notes (team members only).
// Team members = emails listed in FEEDBACK_ADMIN_EMAILS in .env.local.
import { getCurrentUser, isFeedbackAdmin } from '@/lib/auth';
import { connectDb } from '@/lib/db';
import { HttpError, handle, ok, readJson } from '@/lib/http';
import { Feedback } from '@/lib/models/Feedback';
import { feedbackSchema } from '@/lib/schemas';

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user) throw new HttpError(401, 'Please log in first.');
  if (!isFeedbackAdmin(user)) throw new HttpError(403, 'Only the project team can see the testing log.');
  return user;
}

export async function POST(request: Request) {
  return handle(async () => {
    const user = await requireAdmin();
    const input = feedbackSchema.parse(await readJson(request));
    await connectDb();
    const doc = await Feedback.create({ userId: user.id, ...input });
    return ok({ id: String(doc._id) }, 201);
  });
}

export async function GET() {
  return handle(async () => {
    await requireAdmin();
    await connectDb();
    const list = await Feedback.find().sort({ createdAt: -1 }).limit(200).lean();
    return ok(list);
  });
}
