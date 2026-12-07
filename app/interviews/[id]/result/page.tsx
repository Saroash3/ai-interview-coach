// /interviews/[id]/result — scores, checklist per question, model answers.
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { InterviewResult } from '@/components/InterviewResult';
import { requirePageUser } from '@/lib/auth';
import { markStuckAsFailed } from '@/lib/grading';
import { getOwnedInterview } from '@/lib/owned';
import { interviewView } from '@/lib/views';

export const metadata: Metadata = { title: 'Interview result' };

export default async function InterviewResultPage({ params }: PageProps<'/interviews/[id]/result'>) {
  const user = await requirePageUser();
  const { id } = await params;
  let iv = await getOwnedInterview(id, user.id).catch(() => null);
  if (!iv) notFound();
  if (iv.status !== 'completed') redirect(`/interviews/${id}`);
  if (await markStuckAsFailed(id, iv.questions)) iv = await getOwnedInterview(id, user.id);
  return (
    <div className="container-page max-w-3xl py-10">
      <InterviewResult initial={JSON.parse(JSON.stringify(interviewView(iv)))} />
    </div>
  );
}
