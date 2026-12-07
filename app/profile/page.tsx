// /profile — account details, plan, and full history.
import { CheckCircle2, CircleDashed, FileText, XCircle } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ProfileForm } from '@/components/ProfileForm';
import { Badge, PageHeader } from '@/components/ui';
import { requirePageUser } from '@/lib/auth';
import { connectDb } from '@/lib/db';
import { formatDate, titleCase } from '@/lib/format';
import { Interview } from '@/lib/models/Interview';
import { McqTest } from '@/lib/models/McqTest';
import { Resume } from '@/lib/models/Resume';

export const metadata: Metadata = { title: 'Profile' };

/* eslint-disable @typescript-eslint/no-explicit-any */

export default async function ProfilePage() {
  const user = await requirePageUser();
  await connectDb();
  const [interviews, tests, resume] = await Promise.all([
    Interview.find({ userId: user.id }).sort({ createdAt: -1 }).limit(50).select('-questions').lean<any[]>(),
    McqTest.find({ userId: user.id }).sort({ createdAt: -1 }).limit(50).select('-questions').lean<any[]>(),
    Resume.findOne({ userId: user.id }).sort({ createdAt: -1 }).select('createdAt parsed.name').lean<any>(),
  ]);

  return (
    <div className="container-page max-w-4xl py-10">
      <PageHeader title="Profile" />

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card space-y-5">
          <h2 className="font-semibold">Account</h2>
          <ProfileForm name={user.name} />
          <div className="text-sm">
            <p className="text-muted">Email</p>
            <p>{user.email}</p>
          </div>
        </section>
        <section className="card space-y-4">
          <h2 className="font-semibold">Plan</h2>
          <p className="text-3xl font-bold">{user.plan === 'pro' ? 'Pro' : 'Free'}</p>
          <p className="text-sm text-muted">{user.role === 'admin' ? 'Admin account: Pro is included, no payment needed.' : user.plan === 'pro' ? 'Unlimited interviews (demo).' : '2 interviews a month, unlimited MCQ tests.'}</p>
          {user.role !== 'admin' && <Link href="/pricing" className="btn btn-secondary">{user.plan === 'pro' ? 'Manage plan' : 'Upgrade (demo)'}</Link>}
          <div className="border-t border-line-soft pt-4 text-sm">
            <p className="flex items-center gap-2 text-muted"><FileText className="size-4" aria-hidden /> Resume</p>
            <p className="mt-1">{resume ? `Saved ${formatDate(resume.createdAt)}` : 'Not added yet'} · <Link href="/resume" className="text-primary hover:underline">{resume ? 'Update' : 'Add'}</Link></p>
          </div>
        </section>
      </div>

      <section className="card mt-6" aria-labelledby="hist-i">
        <h2 id="hist-i" className="font-semibold">Interviews</h2>
        {interviews.length === 0 ? <p className="mt-3 text-sm text-muted">None yet.</p> : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-muted"><tr><th className="py-2 pr-4 font-medium">Role</th><th className="py-2 pr-4 font-medium">Level</th><th className="py-2 pr-4 font-medium">Date</th><th className="py-2 pr-4 font-medium">Status</th><th className="py-2 text-right font-medium">Score</th></tr></thead>
              <tbody className="divide-y divide-line-soft">
                {interviews.map((i) => (
                  <tr key={String(i._id)}>
                    <td className="py-3 pr-4"><Link href={i.status === 'completed' ? `/interviews/${i._id}/result` : `/interviews/${i._id}`} className="font-medium hover:text-primary">{i.jobTitle}</Link></td>
                    <td className="py-3 pr-4 text-muted">{titleCase(i.seniority)} · {titleCase(i.difficulty)}</td>
                    <td className="py-3 pr-4 text-muted">{formatDate(i.createdAt)}</td>
                    <td className="py-3 pr-4">
                      {i.status !== 'completed' ? <Badge tone="info" icon={CircleDashed}>{i.status === 'scheduled' ? 'Scheduled' : 'In progress'}</Badge>
                        : i.verdict === 'meets' ? <Badge tone="success" icon={CheckCircle2}>Meets bar</Badge>
                        : i.verdict === 'not_yet' ? <Badge tone="warning" icon={XCircle}>Not yet</Badge>
                        : <Badge tone="info" icon={CircleDashed}>Scoring</Badge>}
                    </td>
                    <td className="py-3 text-right font-mono font-bold">{i.overallScore ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card mt-6" aria-labelledby="hist-m">
        <h2 id="hist-m" className="font-semibold">MCQ tests</h2>
        {tests.length === 0 ? <p className="mt-3 text-sm text-muted">None yet.</p> : (
          <ul className="mt-3 divide-y divide-line-soft text-sm">
            {tests.map((t) => (
              <li key={String(t._id)} className="flex items-center justify-between gap-3 py-3">
                <Link href={t.status === 'submitted' ? `/mcq/${t._id}/result` : `/mcq/${t._id}`} className="font-medium hover:text-primary">
                  {t.domain} · {t.questionCount} questions
                </Link>
                <span className="text-muted">{formatDate(t.createdAt)}</span>
                <span className="font-mono font-bold">{t.status === 'submitted' ? t.score : 'Not submitted'}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
