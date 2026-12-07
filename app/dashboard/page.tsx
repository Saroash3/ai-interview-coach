// Dashboard: upcoming interviews, recent results, score chart, best and weakest topics.
import { CalendarClock, CheckCircle2, CircleDashed, ListChecks, Mic, Plus, TrendingDown, TrendingUp, XCircle } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ScoreChart } from '@/components/ScoreChart';
import { Badge, EmptyState, PageHeader } from '@/components/ui';
import { requirePageUser } from '@/lib/auth';
import { formatDate, formatDateTime } from '@/lib/format';
import { getStats } from '@/lib/stats';

export const metadata: Metadata = { title: 'Dashboard' };

export default async function DashboardPage() {
  const user = await requirePageUser();
  const stats = await getStats(user.id);

  return (
    <div className="container-page py-10">
      <PageHeader
        title={`Hi, ${user.name.split(' ')[0]}`}
        subtitle="Your practice at a glance."
        action={
          <div className="flex flex-wrap gap-2">
            <Link href="/mcq/new" className="btn btn-secondary"><ListChecks className="size-4" aria-hidden /> MCQ test</Link>
            <Link href="/interviews/new" className="btn btn-primary"><Plus className="size-4" aria-hidden /> New interview</Link>
          </div>
        }
      />

      <dl className="grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: 'Interviews done', value: stats.counts.interviews },
          { label: 'MCQ tests done', value: stats.counts.tests },
          { label: 'Average score', value: stats.counts.average ?? '—' },
        ].map((s) => (
          <div key={s.label} className="card">
            <dt className="text-xs text-muted sm:text-sm">{s.label}</dt>
            <dd className="mt-1 font-mono text-2xl font-bold sm:text-3xl">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2" aria-labelledby="chart-h">
          <h2 id="chart-h" className="font-semibold">Score over time</h2>
          <div className="mt-4">
            {stats.chart.length > 0 ? (
              <ScoreChart points={stats.chart} />
            ) : (
              <EmptyState icon={TrendingUp} title="No scores yet" text="Finish an interview or an MCQ test and your progress line appears here." />
            )}
          </div>
        </section>

        <section className="card" aria-labelledby="up-h">
          <h2 id="up-h" className="font-semibold">Upcoming</h2>
          {stats.upcoming.length === 0 ? (
            <p className="mt-4 text-sm text-muted">Nothing scheduled. <Link href="/interviews/new" className="text-primary hover:underline">Schedule one</Link>.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {stats.upcoming.slice(0, 5).map((i) => (
                <li key={i.id}>
                  <Link href={`/interviews/${i.id}`} className="block rounded-xl bg-surface-alt p-3 transition-colors hover:bg-line-soft">
                    <p className="font-medium">{i.jobTitle}</p>
                    <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
                      <CalendarClock className="size-4" aria-hidden />
                      {formatDateTime(i.scheduledFor)} · {i.questionCount} questions
                    </p>
                    {i.status === 'in_progress' && <span className="mt-2 inline-block"><Badge tone="warning" icon={CircleDashed}>In progress</Badge></span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2" aria-labelledby="recent-h">
          <h2 id="recent-h" className="font-semibold">Recent results</h2>
          {stats.recent.length === 0 ? (
            <div className="mt-4"><EmptyState icon={Mic} title="No results yet" text="Your first interview takes about 3 minutes." href="/interviews/new" cta="Start an interview" /></div>
          ) : (
            <ul className="mt-4 divide-y divide-line-soft">
              {stats.recent.map((r) => (
                <li key={r.id}>
                  <Link href={r.kind === 'interview' ? `/interviews/${r.id}/result` : `/mcq/${r.id}/result`} className="flex items-center justify-between gap-3 py-3 hover:text-primary">
                    <div className="min-w-0">
                      <p className="truncate font-medium">{r.title}</p>
                      <p className="text-sm text-muted">{r.kind === 'interview' ? 'Interview' : 'MCQ'} · {formatDate(r.date)}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      {r.verdict === 'meets' && <Badge tone="success" icon={CheckCircle2}>Meets bar</Badge>}
                      {r.verdict === 'not_yet' && <Badge tone="warning" icon={XCircle}>Not yet</Badge>}
                      <span className="font-mono text-lg font-bold">{r.score ?? '…'}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card space-y-5" aria-labelledby="topics-h">
          <h2 id="topics-h" className="font-semibold">Topics</h2>
          <TopicList title="Best" icon={TrendingUp} items={stats.best.map((t) => ({ name: t.topic, value: `${t.percent}%` }))} />
          <TopicList title="Weakest" icon={TrendingDown} items={stats.weakest.map((t) => ({ name: t.topic, value: `${t.percent}%` }))} />
          {stats.practise.length > 0 && <TopicList title="Keep practising (interviews)" icon={CircleDashed} items={stats.practise.map((p) => ({ name: p, value: '' }))} />}
          {stats.best.length === 0 && <p className="text-sm text-muted">Topic scores come from MCQ tests. <Link href="/mcq/new" className="text-primary hover:underline">Take one</Link>.</p>}
        </section>
      </div>
    </div>
  );
}

function TopicList({ title, icon: Icon, items }: { title: string; icon: typeof TrendingUp; items: { name: string; value: string }[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="flex items-center gap-1.5 text-sm font-medium text-muted"><Icon className="size-4" aria-hidden /> {title}</h3>
      <ul className="mt-2 space-y-1.5 text-sm">
        {items.map((t) => (
          <li key={t.name} className="flex justify-between gap-3"><span>{t.name}</span><span className="font-mono text-muted">{t.value}</span></li>
        ))}
      </ul>
    </div>
  );
}
