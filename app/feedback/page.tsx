// /feedback — the team's user-testing log (stage 7). Only team emails from FEEDBACK_ADMIN_EMAILS can see it.
import { Lock } from 'lucide-react';
import type { Metadata } from 'next';
import { FeedbackForm } from '@/components/FeedbackLog';
import { EmptyState, PageHeader } from '@/components/ui';
import { isFeedbackAdmin, requirePageUser } from '@/lib/auth';
import { connectDb } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { Feedback } from '@/lib/models/Feedback';

export const metadata: Metadata = { title: 'Testing log' };

/* eslint-disable @typescript-eslint/no-explicit-any */

export default async function FeedbackPage() {
  const user = await requirePageUser();
  if (!isFeedbackAdmin(user)) {
    return (
      <div className="container-page max-w-2xl py-10">
        <EmptyState icon={Lock} title="Team only" text="The user-testing log is only visible to the project team." href="/dashboard" cta="Back to dashboard" />
      </div>
    );
  }
  await connectDb();
  const entries = await Feedback.find().sort({ createdAt: -1 }).limit(200).lean<any[]>();

  return (
    <div className="container-page max-w-5xl py-10">
      <PageHeader title="User-testing log" subtitle="Who tried what, what went wrong, and what we changed. Use first names or aliases only." />
      <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
        <FeedbackForm />
        <section aria-labelledby="log-h" className="space-y-3">
          <h2 id="log-h" className="font-semibold">{entries.length} entr{entries.length === 1 ? 'y' : 'ies'}</h2>
          {entries.map((e) => (
            <article key={String(e._id)} className="card text-sm">
              <div className="flex justify-between gap-3"><p className="font-semibold">{e.interviewerName}</p><p className="text-muted">{formatDate(e.createdAt)}</p></div>
              <dl className="mt-3 space-y-2">
                <div><dt className="text-muted">Tried</dt><dd>{e.whatTheyTried}</dd></div>
                {e.whatWentWrong && <div><dt className="text-danger">Went wrong</dt><dd>{e.whatWentWrong}</dd></div>}
                {e.whatWeFixed && <div><dt className="text-success">Fixed</dt><dd>{e.whatWeFixed}</dd></div>}
              </dl>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
