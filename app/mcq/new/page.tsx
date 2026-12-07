// /mcq/new — set up a multiple-choice screening test.
import type { Metadata } from 'next';
import { McqSetupForm } from '@/components/McqSetupForm';
import { PageHeader } from '@/components/ui';
import { requirePageUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'New MCQ test' };

export default async function NewMcqPage() {
  await requirePageUser();
  return (
    <div className="container-page max-w-2xl py-10">
      <PageHeader title="MCQ screening test" subtitle="Like the online tests companies send before an interview. Technical topics only — never your resume." />
      <McqSetupForm />
    </div>
  );
}
