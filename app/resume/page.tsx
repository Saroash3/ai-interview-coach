// /resume — upload or paste a resume, check it, save it.
import type { Metadata } from 'next';
import { PrivacyNotice } from '@/components/PrivacyNotice';
import { ResumeEditor } from '@/components/ResumeEditor';
import { ResumeSummary } from '@/components/ResumeSummary';
import { PageHeader } from '@/components/ui';
import { requirePageUser } from '@/lib/auth';
import { connectDb } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { Resume } from '@/lib/models/Resume';
import type { ParsedResume } from '@/lib/schemas';

export const metadata: Metadata = { title: 'Resume' };

export default async function ResumePage() {
  const user = await requirePageUser();
  await connectDb();
  const doc = await Resume.findOne({ userId: user.id }).sort({ createdAt: -1 }).lean<{ parsed: ParsedResume; createdAt: Date }>();
  // Plain JSON copy so it can be passed to a client component.
  const saved = doc ? (JSON.parse(JSON.stringify(doc.parsed)) as ParsedResume) : null;

  return (
    <div className="container-page max-w-4xl py-10">
      <PageHeader title="Your resume" subtitle="About one in five interview questions asks you to explain something from here." />
      <div className="space-y-6">
        <PrivacyNotice />
        {saved && (
          <section className="card" aria-labelledby="saved-h">
            <h2 id="saved-h" className="mb-4 text-sm font-medium text-muted">Saved {formatDate(doc!.createdAt)}</h2>
            <ResumeSummary resume={saved} />
          </section>
        )}
        <ResumeEditor saved={saved} />
      </div>
    </div>
  );
}
