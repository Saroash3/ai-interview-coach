// /mcq/[id] — take the test.
import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { McqRunner } from '@/components/McqRunner';
import { PageHeader } from '@/components/ui';
import { requirePageUser } from '@/lib/auth';
import { titleCase } from '@/lib/format';
import { getOwnedMcq } from '@/lib/owned';
import { mcqView } from '@/lib/views';

export const metadata: Metadata = { title: 'MCQ test' };

export default async function McqPage({ params }: PageProps<'/mcq/[id]'>) {
  const user = await requirePageUser();
  const { id } = await params;
  const test = await getOwnedMcq(id, user.id).catch(() => null);
  if (!test) notFound();
  if (test.status === 'submitted') redirect(`/mcq/${id}/result`);
  // mcqView removes correctIndex and explanation before anything reaches the browser.
  const view = JSON.parse(JSON.stringify(mcqView(test)));
  return (
    <div className="container-page max-w-3xl py-10">
      <PageHeader title={`${test.domain} MCQ test`} subtitle={`${titleCase(test.seniority)} · ${titleCase(test.difficulty)} · ${test.questions.length} questions`} />
      <McqRunner test={view} />
    </div>
  );
}
