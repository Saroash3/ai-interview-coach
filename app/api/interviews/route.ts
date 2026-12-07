// POST /api/interviews — schedule a new interview: research the company (if possible),
//                        then create the questions and their rubrics ONCE.
// GET  /api/interviews — the user's interviews, newest first.
import { isValidObjectId } from 'mongoose';
import { generateQuestions, researchCompany } from '@/lib/ai';
import { getCurrentUser, requireUserId } from '@/lib/auth';
import { FREE_INTERVIEWS_PER_MONTH, RESUME_QUESTION_SHARE } from '@/lib/config';
import { connectDb } from '@/lib/db';
import { HttpError, handle, ok, readJson } from '@/lib/http';
import { Interview } from '@/lib/models/Interview';
import { Resume } from '@/lib/models/Resume';
import { checkAiRateLimit } from '@/lib/rateLimit';
import { interviewCreateSchema, type ParsedResume } from '@/lib/schemas';
import { questionMix } from '@/lib/scoring';
import { interviewListItem } from '@/lib/views';

// AI calls can take a while (model fallback + retries); allow up to 5 minutes on Vercel.
export const maxDuration = 300;

export async function POST(request: Request) {
  return handle(async () => {
    const user = await getCurrentUser();
    if (!user) throw new HttpError(401, 'Please log in first.');
    const input = interviewCreateSchema.parse(await readJson(request));
    await connectDb();

    // Free plan: limited interviews per calendar month (simulated plans).
    if (user.plan === 'free') {
      const monthStart = new Date();
      monthStart.setDate(1);
      monthStart.setHours(0, 0, 0, 0);
      const used = await Interview.countDocuments({ userId: user.id, createdAt: { $gte: monthStart } });
      if (used >= FREE_INTERVIEWS_PER_MONTH) {
        throw new HttpError(403, `The Free plan includes ${FREE_INTERVIEWS_PER_MONTH} interviews a month. Upgrade to Pro on the Pricing page (demo, no real payment).`);
      }
    }

    // The resume must belong to this user. No resume = no resume questions.
    let resume: ParsedResume | null = null;
    let resumeId: string | undefined;
    if (input.includeResumeQuestions) {
      const filter = input.resumeId && isValidObjectId(input.resumeId) ? { _id: input.resumeId, userId: user.id } : { userId: user.id };
      const doc = await Resume.findOne(filter).sort({ createdAt: -1 }).lean<{ _id: unknown; parsed: ParsedResume }>();
      if (doc) {
        resume = doc.parsed;
        resumeId = String(doc._id);
      }
    }

    const total = input.questionCount;
    const mix = questionMix(total, Boolean(resume), RESUME_QUESTION_SHARE);
    checkAiRateLimit(user.id, input.companyName ? 2 : 1);

    const company = input.companyName
      ? await researchCompany(input.companyName, input.jobTitle)
      : { status: 'none' as const, facts: [] };

    const questions = await generateQuestions({
      domain: input.domain,
      seniority: input.seniority,
      difficulty: input.difficulty,
      jobTitle: input.jobTitle,
      jobDescription: input.jobDescription,
      domainCount: mix.domain,
      resumeCount: mix.resume,
      resume,
      companyFacts: company.facts.map((f) => f.text),
    });

    const doc = await Interview.create({
      userId: user.id,
      resumeId,
      jobTitle: input.jobTitle,
      jobDescription: input.jobDescription,
      domain: input.domain,
      seniority: input.seniority,
      difficulty: input.difficulty,
      questionCount: questions.length,
      includeResumeQuestions: Boolean(resume),
      company: { name: input.companyName, facts: company.facts, status: company.status },
      scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : new Date(),
      questions: questions.map((q) => ({ ...q, gradingStatus: 'not_answered' })),
    });
    return ok({ id: String(doc._id) }, 201);
  });
}

export async function GET() {
  return handle(async () => {
    const userId = await requireUserId();
    await connectDb();
    const list = await Interview.find({ userId }).sort({ createdAt: -1 }).limit(100).select('-questions').lean();
    return ok(list.map(interviewListItem));
  });
}
