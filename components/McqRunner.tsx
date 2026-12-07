'use client';
// Taking an MCQ test. The browser never receives the correct answers;
// they come back from the server only after submitting.
import { Send } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';
import { MCQ_SECONDS_PER_QUESTION } from '@/lib/config';
import type { McqView } from '@/lib/views';
import { Alert, Spinner } from './ui';

const LETTERS = ['A', 'B', 'C', 'D'];

export function McqRunner({ test }: { test: McqView }) {
  const router = useRouter();
  const [answers, setAnswers] = useState<(number | null)[]>(() => test.questions.map(() => null));
  const [secondsLeft, setSecondsLeft] = useState(test.questions.length * MCQ_SECONDS_PER_QUESTION);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const answeredCount = answers.filter((a) => a !== null).length;

  const submit = useCallback(async () => {
    setBusy(true);
    setError('');
    const res = await api(`/api/mcq/${test.id}/submit`, { body: { answers } });
    if (!res.ok && res.status !== 409) {
      setBusy(false);
      return setError(res.error);
    }
    router.push(`/mcq/${test.id}/result`);
  }, [answers, router, test.id]);

  useEffect(() => {
    if (!test.timed || busy || secondsLeft <= 0) return;
    // Tick once a second; at zero the test is submitted automatically.
    const t = setTimeout(() => {
      setSecondsLeft(secondsLeft - 1);
      if (secondsLeft - 1 <= 0) void submit();
    }, 1000);
    return () => clearTimeout(t);
  }, [test.timed, secondsLeft, busy, submit]);

  const mm = Math.floor(Math.max(0, secondsLeft) / 60);
  const ss = String(Math.max(0, secondsLeft) % 60).padStart(2, '0');

  return (
    <div className="space-y-5">
      <div className="sticky top-16 z-30 -mx-4 flex items-center justify-between gap-4 border-b border-line-soft bg-bg/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:border">
        <p className="text-sm text-muted"><span className="font-mono text-fg">{answeredCount}</span> of {test.questions.length} answered</p>
        {test.timed && (
          <p role="timer" aria-label={`${mm} minutes ${ss} seconds left`} className={`font-mono text-lg font-bold tabular-nums ${secondsLeft < 60 ? 'text-danger' : ''}`}>
            {mm}:{ss}
          </p>
        )}
      </div>

      <ol className="space-y-4">
        {test.questions.map((q, i) => (
          <li key={i} className="card">
            <fieldset>
              <legend className="font-medium">
                <span className="mr-2 font-mono text-sm text-muted">{i + 1}.</span>
                <span className="whitespace-pre-wrap">{q.text}</span>
              </legend>
              <p className="mt-1 text-xs text-muted">{q.topic}</p>
              <div className="mt-4 grid gap-2">
                {q.options.map((opt: string, j: number) => (
                  <label
                    key={j}
                    className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
                      answers[i] === j ? 'border-primary bg-surface-alt' : 'border-line-soft hover:border-line'
                    }`}
                  >
                    <input type="radio" name={`q${i}`} className="sr-only" checked={answers[i] === j} onChange={() => setAnswers((a) => a.map((x, k) => (k === i ? j : x)))} />
                    <span className={`grid size-6 shrink-0 place-items-center rounded-md font-mono text-xs font-bold ${answers[i] === j ? 'bg-primary text-on-primary' : 'bg-surface-alt text-muted'}`}>{LETTERS[j]}</span>
                    <span className="pt-0.5">{opt}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ol>

      {error && <Alert tone="danger">{error}</Alert>}
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={submit} className="btn btn-primary" disabled={busy}>
          {busy ? <Spinner label="Marking…" /> : <><Send className="size-4" aria-hidden /> Submit test</>}
        </button>
        {answeredCount < test.questions.length && <span className="text-sm text-muted">Unanswered questions count as wrong.</span>}
      </div>
    </div>
  );
}
