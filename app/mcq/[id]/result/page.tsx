// /mcq/[id]/result — score, per-topic scores, and every answer with its explanation.
import { CheckCircle2, XCircle } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Badge, PageHeader, ScoreBar } from '@/components/ui';
import { requirePageUser } from '@/lib/auth';
import { titleCase } from '@/lib/format';
import { getOwnedMcq } from '@/lib/owned';
import { mcqView } from '@/lib/views';

export const metadata: Metadata = { title: 'MCQ result' };
const LETTERS = ['A', 'B', 'C', 'D'];

export default async function McqResultPage({ params }: PageProps<'/mcq/[id]/result'>) {
  const user = await requirePageUser();
  const { id } = await params;
  const doc = await getOwnedMcq(id, user.id).catch(() => null);
  if (!doc) notFound();
  if (doc.status !== 'submitted') redirect(`/mcq/${id}`);
  const t = mcqView(doc);
  const correct = t.questions.filter((q) => q.chosenIndex === q.correctIndex).length;

  return (
    <div className="container-page max-w-3xl py-10">
      <PageHeader title={`${t.domain} MCQ result`} subtitle={`${titleCase(t.seniority)} · ${titleCase(t.difficulty)}`} />

      <section className="card grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
        <div>
          <p className="font-mono text-6xl font-extrabold text-primary">{t.score}</p>
          <p className="text-sm text-muted">{correct} of {t.questions.length} correct</p>
        </div>
        <div>
          <h2 className="text-sm font-medium text-muted">By topic (weakest first)</h2>
          <ul className="mt-3 space-y-3">
            {t.topicScores.map((s) => (
              <li key={s.topic}>
                <div className="mb-1 flex justify-between text-sm"><span>{s.topic}</span><span className="font-mono text-muted">{s.correct}/{s.total} · {s.percent}%</span></div>
                <ScoreBar score={s.percent} mark={60} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <ol className="mt-6 space-y-4">
        {t.questions.map((q, i) => {
          const right = q.chosenIndex === q.correctIndex;
          return (
            <li key={i} className="card text-sm">
              <div className="flex items-start justify-between gap-3">
                <p className="font-medium"><span className="mr-2 font-mono text-muted">{i + 1}.</span><span className="whitespace-pre-wrap">{q.text}</span></p>
                {right ? <Badge tone="success" icon={CheckCircle2}>Correct</Badge> : <Badge tone="danger" icon={XCircle}>{q.chosenIndex === null ? 'Skipped' : 'Wrong'}</Badge>}
              </div>
              <ul className="mt-3 space-y-1.5">
                {q.options.map((o: string, j: number) => (
                  <li
                    key={j}
                    className={`flex gap-3 rounded-lg px-3 py-2 ${j === q.correctIndex ? 'bg-success-bg' : j === q.chosenIndex ? 'bg-danger-bg' : ''}`}
                  >
                    <span className="font-mono font-bold text-muted">{LETTERS[j]}</span>
                    <span>{o}</span>
                    {j === q.correctIndex && <span className="ml-auto shrink-0 font-semibold text-success">Correct answer</span>}
                    {j === q.chosenIndex && j !== q.correctIndex && <span className="ml-auto shrink-0 font-semibold text-danger">Your answer</span>}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-muted"><span className="font-medium text-fg">Why: </span>{q.explanation}</p>
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/mcq/new" className="btn btn-primary">Take another test</Link>
        <Link href="/dashboard" className="btn btn-secondary">Back to dashboard</Link>
      </div>
    </div>
  );
}
