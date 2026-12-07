'use client';
// Interview result. Answers are graded in the background, so this page checks
// for updates every few seconds until every answer has a score.
import { AlertTriangle, CheckCircle2, ChevronDown, CircleDashed, FileText, Loader2, MinusCircle, RotateCw, XCircle } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { titleCase } from '@/lib/format';
import type { InterviewView } from '@/lib/views';
import { Alert, Badge, ScoreBar } from './ui';

type Question = InterviewView['questions'][number];

export function InterviewResult({ initial }: { initial: InterviewView }) {
  const [iv, setIv] = useState(initial);
  const [error, setError] = useState('');
  // Still waiting = no final score yet and at least one answer is in the scoring queue.
  const pending = iv.overallScore === null && iv.questions.some((q) => q.gradingStatus === 'queued');

  const reload = useCallback(async () => {
    const res = await api<InterviewView>(`/api/interviews/${iv.id}`);
    if (res.ok) setIv(res.data);
  }, [iv.id]);

  useEffect(() => {
    if (!iv.questions.some((q) => q.gradingStatus === 'queued')) return;
    const t = setInterval(reload, 3000);
    return () => clearInterval(t);
  }, [iv.questions, reload]);

  async function retry(questionId: string) {
    setError('');
    const res = await api(`/api/interviews/${iv.id}/regrade`, { body: { questionId } });
    if (!res.ok) setError(res.error);
    await reload();
  }

  const graded = iv.questions.filter((q) => q.gradingStatus === 'done').length;

  return (
    <div className="space-y-6">
      <section className="card">
        <p className="text-sm text-muted">{iv.domain} · {titleCase(iv.seniority)} · {titleCase(iv.difficulty)}</p>
        <h1 className="mt-1 text-2xl font-bold">{iv.jobTitle}</h1>

        {iv.overallScore !== null ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
            <div>
              <p className="font-mono text-6xl font-extrabold text-primary">{iv.overallScore}</p>
              <p className="text-sm text-muted">out of 100 · pass mark {iv.passMark}</p>
            </div>
            <div className="space-y-3">
              <ScoreBar score={iv.overallScore} mark={iv.passMark ?? undefined} />
              {iv.verdict === 'meets' ? (
                <Badge tone="success" icon={CheckCircle2}>Meets the bar for this level</Badge>
              ) : (
                <Badge tone="warning" icon={AlertTriangle}>Not yet at the bar for this level</Badge>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 flex items-center gap-3 rounded-xl bg-surface-alt p-4" role="status">
            {pending ? <Loader2 className="size-5 animate-spin text-primary" aria-hidden /> : <AlertTriangle className="size-5 text-warning" aria-hidden />}
            <div>
              <p className="font-medium">{pending ? 'Scoring your answers…' : 'Some answers could not be scored'}</p>
              <p className="text-sm text-muted">
                {graded} of {iv.questions.length} scored.{' '}
                {pending ? 'Your answers are saved. You can leave this page and come back later.' : 'Press "Retry scoring" on those answers below.'}
              </p>
            </div>
          </div>
        )}
      </section>

      {error && <Alert tone="danger">{error}</Alert>}

      {iv.overallScore !== null && (iv.summary.strengths.length > 0 || iv.summary.practise.length > 0) && (
        <section className="grid gap-4 sm:grid-cols-2">
          <div className="card">
            <h2 className="flex items-center gap-2 font-semibold"><CheckCircle2 className="size-4 text-success" aria-hidden /> Strengths</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{iv.summary.strengths.map((s) => <li key={s}>{s}</li>)}</ul>
            {iv.summary.strengths.length === 0 && <p className="mt-3 text-sm text-muted">No key point was fully covered yet.</p>}
          </div>
          <div className="card">
            <h2 className="flex items-center gap-2 font-semibold"><CircleDashed className="size-4 text-warning" aria-hidden /> Practise next</h2>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">{iv.summary.practise.map((s) => <li key={s}>{s}</li>)}</ul>
          </div>
        </section>
      )}

      <section aria-labelledby="q-h" className="space-y-3">
        <h2 id="q-h" className="font-semibold">Question by question</h2>
        {iv.questions.map((q, i) => <QuestionCard key={q.id} q={q} n={i + 1} onRetry={() => retry(q.id)} />)}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/interviews/new" className="btn btn-primary">Practise again</Link>
        <Link href="/dashboard" className="btn btn-secondary">Back to dashboard</Link>
        <Link href="/about" className="btn btn-ghost">How is this scored?</Link>
      </div>
    </div>
  );
}

const RESULT = {
  covered: { label: 'Covered', icon: CheckCircle2, cls: 'text-success' },
  partial: { label: 'Partly', icon: MinusCircle, cls: 'text-warning' },
  missing: { label: 'Missing', icon: XCircle, cls: 'text-danger' },
} as const;

function QuestionCard({ q, n, onRetry }: { q: Question; n: number; onRetry: () => void }) {
  const [busy, setBusy] = useState(false);
  const grading = q.grading;

  return (
    <details className="card group" open={n === 1}>
      <summary className="flex cursor-pointer list-none items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm text-muted">Q{n}</span>
            {q.type === 'resume' && <Badge tone="info" icon={FileText}>Resume question</Badge>}
          </div>
          <p className="mt-1 font-medium">{q.text}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {q.gradingStatus === 'done' && <span className="font-mono text-xl font-bold">{q.score}</span>}
          {q.gradingStatus === 'queued' && <Badge tone="info" icon={Loader2}>Scoring…</Badge>}
          {q.gradingStatus === 'failed' && <Badge tone="danger">Not scored</Badge>}
          <ChevronDown className="size-5 text-muted transition-transform group-open:rotate-180" aria-hidden />
        </div>
      </summary>

      <div className="mt-5 space-y-5 border-t border-line-soft pt-5 text-sm">
        <div>
          <h3 className="font-medium text-muted">Your answer</h3>
          <p className="mt-1 whitespace-pre-wrap">{q.answer ? q.answer : <span className="italic text-muted">No answer</span>}</p>
        </div>

        {q.gradingStatus === 'failed' && (
          <Alert tone="danger" title="Scoring failed">
            <p>{q.gradingError || 'The AI did not answer in time.'} Your answer is saved.</p>
            <button
              className="btn btn-secondary mt-3"
              disabled={busy}
              onClick={async () => { setBusy(true); await onRetry(); setBusy(false); }}
            >
              <RotateCw className="size-4" aria-hidden /> Retry scoring
            </button>
          </Alert>
        )}

        {grading && (
          <>
            <div>
              <h3 className="font-medium text-muted">Checklist</h3>
              <ul className="mt-2 space-y-2">
                {grading.keyPoints.map((k) => {
                  const r = RESULT[k.result];
                  return (
                    <li key={k.id} className="rounded-xl bg-surface-alt p-3">
                      <div className="flex items-start justify-between gap-3">
                        <span>{k.point}</span>
                        <span className={`inline-flex shrink-0 items-center gap-1 font-semibold ${r.cls}`}>
                          <r.icon className="size-4" aria-hidden /> {r.label} · {k.pointsAwarded}/{k.weight}
                        </span>
                      </div>
                      {k.evidence && <p className="mt-1 text-muted">“{k.evidence}”</p>}
                    </li>
                  );
                })}
              </ul>
            </div>
            {grading.factualErrors.length > 0 && (
              <div>
                <h3 className="font-medium text-danger">Factual errors (−10 each)</h3>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {grading.factualErrors.map((e, i) => <li key={i}><span className="font-medium">{e.text}</span> — {e.why}</li>)}
                </ul>
              </div>
            )}
            <div>
              <h3 className="font-medium text-muted">Feedback</h3>
              <p className="mt-1">{grading.feedback}</p>
            </div>
            {grading.model && <p className="text-xs text-muted">Scored by {grading.model}</p>}
            {grading.modelAnswer && (
              <div className="rounded-xl border border-line-soft p-4">
                <h3 className="font-medium text-accent">Model answer</h3>
                <p className="mt-1">{grading.modelAnswer}</p>
              </div>
            )}
          </>
        )}
      </div>
    </details>
  );
}
