// /interviews/[id] — the live interview (or a redirect to the result if it is finished).
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { LiveInterview } from '@/components/LiveInterview';
import { requirePageUser } from '@/lib/auth';
import { getOwnedInterview } from '@/lib/owned';
import { interviewView } from '@/lib/views';

export const metadata: Metadata = { title: 'Interview' };

export default async function InterviewPage({ params }: PageProps<'/interviews/[id]'>) {
  const user = await requirePageUser();
  const { id } = await params;
  const iv = await getOwnedInterview(id, user.id).catch(() => null);
  if (!iv) notFound();
  if (iv.status === 'completed') redirect(`/interviews/${id}/result`);
  const view = JSON.parse(JSON.stringify(interviewView(iv)));
  return (
    <div className="container-page max-w-3xl py-10">
      <LiveInterview interview={view} />
    </div>
  );
}
