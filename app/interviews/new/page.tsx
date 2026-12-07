// /interviews/new — set up a mock interview.
import type { Metadata } from 'next';
import { InterviewSetupForm } from '@/components/InterviewSetupForm';
import { PageHeader } from '@/components/ui';
import { requirePageUser } from '@/lib/auth';
import { FREE_INTERVIEWS_PER_MONTH } from '@/lib/config';
import { connectDb } from '@/lib/db';
import { Interview } from '@/lib/models/Interview';
import { Resume } from '@/lib/models/Resume';

export const metadata: Metadata = { title: 'New interview' };

export default async function NewInterviewPage() {
  const user = await requirePageUser();
  await connectDb();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const [hasResume, usedThisMonth] = await Promise.all([
    Resume.exists({ userId: user.id }),
    Interview.countDocuments({ userId: user.id, createdAt: { $gte: monthStart } }),
  ]);
  const limitReached = user.plan === 'free' && usedThisMonth >= FREE_INTERVIEWS_PER_MONTH;

  return (
    <div className="container-page max-w-3xl py-10">
      <PageHeader
        title="New mock interview"
        subtitle={user.plan === 'free' ? `Free plan: ${Math.max(0, FREE_INTERVIEWS_PER_MONTH - usedThisMonth)} of ${FREE_INTERVIEWS_PER_MONTH} interviews left this month.` : 'Pro plan: unlimited interviews.'}
      />
      <InterviewSetupForm hasResume={Boolean(hasResume)} limitReached={limitReached} />
    </div>
  );
}
