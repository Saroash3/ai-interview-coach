'use client';
// The live interview: one question at a time, no timer.
// Each question is read out loud once when it appears (with a "Read again" button),
// and the user can only continue after typing or speaking an answer.
// Each answer is saved to the server straight away (then graded in the background).
import { Building2, ExternalLink, FileText, Mic, MicOff, Play, Send, Square, Volume2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/client';
import { titleCase } from '@/lib/format';
import type { InterviewView } from '@/lib/views';
import { useReadAloud } from './useReadAloud';
import { useSpeech } from './useSpeech';
import { Alert, Badge, Spinner } from './ui';

export function LiveInterview({ interview }: { interview: InterviewView }) {
  const router = useRouter();
  const firstOpen = interview.questions.findIndex((q) => !q.answered);
  const [phase, setPhase] = useState<'intro' | 'question' | 'finishing'>('intro');
  const [index, setIndex] = useState(firstOpen === -1 ? interview.questions.length : firstOpen);
  const [answer, setAnswer] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const speech = useSpeech((text) => setAnswer((a) => (a ? `${a} ${text}` : text)));
  const { supported: canRead, speaking, speak, stop: stopReading } = useReadAloud();
  const q = interview.questions[index];
  const total = interview.questions.length;
  const hasAnswer = answer.trim().length > 0;

  // Read each question out loud once, when it first appears.
  const readFor = useRef(-1);
  useEffect(() => {
    if (phase !== 'question' || !q || readFor.current === index) return;
    readFor.current = index;
    speak(q.text);
  }, [phase, index, q, speak]);

  function readAgain() {
    if (!q) return;
    speech.stop(); // don't let the mic write down the question
    speak(q.text);
  }

  function toggleMic() {
    if (speech.listening) return speech.stop();
    stopReading(); // don't let the mic hear the question being read
    speech.start();
  }

  const finish = useCallback(async () => {
    setPhase('finishing');
    const res = await api(`/api/interviews/${interview.id}/finish`, { method: 'POST' });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.push(`/interviews/${interview.id}/result`);
  }, [interview.id, router]);

  // Save the current answer, then move to the next question (or finish).
  async function submit() {
    if (!q || saving) return;
    if (!hasAnswer) {
      setError('Type or speak your answer first. There is no timer, so take your time.');
      return;
    }
    speech.stop();
    stopReading();
    setSaving(true);
    setError('');
    const res = await api(`/api/interviews/${interview.id}/answer`, { body: { questionId: q.id, answer } });
    setSaving(false);
    // 409 = already answered (for example a double click): just move on.
    if (!res.ok && res.status !== 409) {
      setError(`${res.error} Your answer is still here; press Submit to try again.`);
      return;
    }
    setAnswer('');
    if (index + 1 >= total) void finish();
    else setIndex(index + 1);
  }

  async function start() {
    await api(`/api/interviews/${interview.id}/start`, { method: 'POST' });
    if (index >= total) return finish();
    setPhase('question');
  }

  if (phase === 'intro') {
    return (
      <div className="space-y-6">
        <section className="card">
          <p className="text-sm text-muted">{interview.domain} · {titleCase(interview.seniority)} · {titleCase(interview.difficulty)}</p>
          <h1 className="mt-1 text-2xl font-bold">{interview.jobTitle}</h1>
          <ul className="mt-5 grid gap-3 text-sm sm:grid-cols-3">
            <li className="rounded-xl bg-surface-alt p-3"><span className="block text-muted">Questions</span><span className="font-mono text-lg font-semibold">{total}</span></li>
            <li className="rounded-xl bg-surface-alt p-3"><span className="block text-muted">Timer</span><span className="text-lg font-semibold">None</span></li>
            <li className="rounded-xl bg-surface-alt p-3"><span className="block text-muted">Answer by</span><span className="text-lg font-semibold">Typing or speaking</span></li>
          </ul>
          <ul className="mt-5 list-disc space-y-1 pl-5 text-sm text-muted">
            <li>Each question is read out loud when it appears. Press <strong className="text-fg">Read again</strong> to hear it once more.</li>
            <li>Take your time. You move to the next question only after you type or speak an answer.</li>
            <li>Clear answers that hit the key ideas score best.</li>
            {index > 0 && <li>You already answered {index} question{index === 1 ? '' : 's'}; we continue from question {index + 1}.</li>}
          </ul>
          <button onClick={start} className="btn btn-primary mt-6"><Play className="size-4" aria-hidden /> {index > 0 ? 'Continue' : 'Start interview'}</button>
        </section>
        <CompanyFacts company={interview.company} />
      </div>
    );
  }

  if (phase === 'finishing') {
    return (
      <div className="card text-center">
        {error ? <Alert tone="danger">{error}</Alert> : <Spinner label="Finishing up…" />}
        {error && <button onClick={finish} className="btn btn-secondary mt-4">Try again</button>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted">Question <span className="font-mono text-fg">{index + 1}</span> of {total}</p>
        <p className="text-sm text-muted">No timer · take your time</p>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-alt" aria-hidden>
        <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${(index / total) * 100}%` }} />
      </div>

      <section key={q.id} className="card space-y-4">
        {q.type === 'resume' && <Badge tone="info" icon={FileText}>Resume question</Badge>}
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-semibold leading-snug">{q.text}</h2>
          {canRead && (
            <button
              type="button"
              onClick={speaking ? stopReading : readAgain}
              className="btn btn-secondary shrink-0"
              aria-label={speaking ? 'Stop reading the question' : 'Read the question again'}
            >
              {speaking ? <><Square className="size-4" aria-hidden /> Stop</> : <><Volume2 className="size-4" aria-hidden /> Read again</>}
            </button>
          )}
        </div>
        <label htmlFor="answer" className="sr-only">Your answer</label>
        <textarea
          id="answer"
          autoFocus
          className="input min-h-48"
          value={answer}
          onChange={(e) => {
            setAnswer(e.target.value);
            if (error) setError('');
          }}
          placeholder={speech.listening ? 'Listening… speak your answer' : 'Type your answer, or press Speak and answer out loud…'}
          maxLength={4000}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) void submit();
          }}
        />
        {error && <Alert tone="danger">{error}</Alert>}
        <div className="flex flex-wrap items-center gap-3">
          <button onClick={() => void submit()} className="btn btn-primary" disabled={saving || !hasAnswer} aria-describedby="submit-hint">
            {saving ? <Spinner label="Saving…" /> : <><Send className="size-4" aria-hidden /> {index + 1 >= total ? 'Submit and finish' : 'Submit and continue'}</>}
          </button>
          {speech.supported && (
            <button onClick={toggleMic} className={`btn ${speech.listening ? 'btn-danger' : 'btn-secondary'}`} aria-pressed={speech.listening}>
              {speech.listening ? <><MicOff className="size-4" aria-hidden /> Stop mic</> : <><Mic className="size-4" aria-hidden /> Speak</>}
            </button>
          )}
          <span id="submit-hint" className="text-xs text-muted">
            {hasAnswer ? 'Ctrl + Enter to submit' : 'Type or speak an answer to continue'}
          </span>
        </div>
      </section>
    </div>
  );
}

function CompanyFacts({ company }: { company: InterviewView['company'] }) {
  if (!company.name) return null;
  return (
    <section className="card" aria-labelledby="co-h">
      <h2 id="co-h" className="flex items-center gap-2 font-semibold"><Building2 className="size-4" aria-hidden /> About {company.name}</h2>
      {company.status === 'found' ? (
        <ul className="mt-4 space-y-3 text-sm">
          {company.facts.map((f, i) => (
            <li key={i}>
              {f.text}{' '}
              <a href={f.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                {f.sourceTitle || 'source'} <ExternalLink className="size-3" aria-hidden /><span className="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-muted">
          Not found. {company.status === 'unavailable' ? 'Company research needs Google Search, which is not on our free AI plan.' : 'We could not find reliable public facts about this company.'} Questions are based on the role only.
        </p>
      )}
    </section>
  );
}
