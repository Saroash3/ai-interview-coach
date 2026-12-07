'use client';
// /interviews/new form: everything needed to create one mock interview.
import { CalendarClock, FileText, ListOrdered, Play } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client';
import { DomainSelect } from './DomainSelect';
import { DEFAULT_INTERVIEW_QUESTIONS, DIFFICULTIES, INTERVIEW_QUESTION_COUNTS, SENIORITIES, type Difficulty, type Domain, type Seniority } from '@/lib/config';
import { titleCase } from '@/lib/format';
import { questionMix } from '@/lib/scoring';
import { Segmented } from './Segmented';
import { Alert, Field, Spinner } from './ui';

export function InterviewSetupForm({ hasResume, limitReached }: { hasResume: boolean; limitReached: boolean }) {
  const router = useRouter();
  const [jobTitle, setJobTitle] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [domain, setDomain] = useState<Domain>('Frontend');
  const [seniority, setSeniority] = useState<Seniority>('junior');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [questionCount, setCount] = useState<number>(DEFAULT_INTERVIEW_QUESTIONS);
  const [includeResume, setIncludeResume] = useState(hasResume);
  const [companyName, setCompany] = useState('');
  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [scheduledAt, setScheduledAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [fields, setFields] = useState<Record<string, string>>({});

  const mix = questionMix(questionCount, includeResume && hasResume);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setFields({});
    if (when === 'later' && !scheduledAt) return setFields({ scheduledFor: 'Pick a date and time.' });
    setBusy(true);
    const res = await api<{ id: string }>('/api/interviews', {
      body: {
        jobTitle,
        jobDescription,
        domain,
        seniority,
        difficulty,
        questionCount,
        includeResumeQuestions: includeResume && hasResume,
        companyName,
        scheduledFor: when === 'later' ? new Date(scheduledAt).toISOString() : undefined,
      },
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      setFields(res.fields ?? {});
      return;
    }
    router.push(when === 'later' ? '/dashboard' : `/interviews/${res.data.id}`);
    router.refresh();
  }

  if (limitReached) {
    return (
      <Alert tone="warning" title="Monthly limit reached">
        The Free plan includes 2 interviews a month. <Link href="/pricing" className="font-semibold text-primary underline">See Pro (demo)</Link> or
        practise with an <Link href="/mcq/new" className="font-semibold text-primary underline">MCQ test</Link> meanwhile.
      </Alert>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6" noValidate>
      {error && <Alert tone="danger">{error}</Alert>}

      <section className="card space-y-5">
        <h2 className="font-semibold">The job</h2>
        <Field id="jobTitle" label="Job title *" error={fields.jobTitle}>
          <input id="jobTitle" className="input" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="e.g. Junior React Developer" required aria-invalid={!!fields.jobTitle} />
        </Field>
        <Field id="jd" label="Job description (optional)" hint="Paste it to get questions closer to the real role." error={fields.jobDescription}>
          <textarea id="jd" className="input min-h-28 text-sm" value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="domain" label="Domain">
            <DomainSelect id="domain" value={domain} onChange={setDomain} />
          </Field>
          <Field id="company" label="Company (optional)" hint="We look up public facts and link each one to its source.">
            <input id="company" className="input" value={companyName} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Acme Labs" />
          </Field>
        </div>
        <Segmented name="seniority" label="Level" value={seniority} onChange={setSeniority} options={SENIORITIES.map((s) => ({ value: s, label: titleCase(s) }))} />
        <Segmented name="difficulty" label="Difficulty" value={difficulty} onChange={setDifficulty} options={DIFFICULTIES.map((d) => ({ value: d, label: titleCase(d) }))} />
      </section>

      <section className="card space-y-5">
        <div>
          <h2 className="font-semibold">Number of questions</h2>
          <p className="mt-1 text-sm text-muted">No timer. Each question is read out to you, and you move on when you have typed or spoken your answer.</p>
        </div>
        <fieldset>
          <legend className="sr-only">Number of questions</legend>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {INTERVIEW_QUESTION_COUNTS.map((n) => (
              <label
                key={n}
                className={`flex cursor-pointer flex-col items-center rounded-xl border px-2 py-3 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
                  questionCount === n ? 'border-primary bg-surface-alt' : 'border-line-soft hover:border-line'
                }`}
              >
                <input type="radio" name="count" className="sr-only" checked={questionCount === n} onChange={() => setCount(n)} />
                <ListOrdered className={`size-4 ${questionCount === n ? 'text-primary' : 'text-muted'}`} aria-hidden />
                <span className="mt-1 font-mono font-semibold">{n}</span>
                <span className="text-xs text-muted">questions</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className="flex items-start justify-between gap-4 rounded-xl bg-surface-alt p-4">
          <div>
            <p id="resume-switch-label" className="flex items-center gap-2 font-medium"><FileText className="size-4" aria-hidden /> Include questions about my resume</p>
            <p className="mt-1 text-sm text-muted">
              {hasResume ? (
                includeResume && mix.resume > 0 ? `${mix.domain} technical + ${mix.resume} about your resume.` : `${mix.domain} technical questions.`
              ) : (
                <>No resume saved yet. <Link href="/resume" className="text-primary hover:underline">Add one</Link> to turn this on.</>
              )}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={includeResume && hasResume}
            aria-labelledby="resume-switch-label"
            disabled={!hasResume}
            onClick={() => setIncludeResume((v) => !v)}
            className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${includeResume && hasResume ? 'bg-primary' : 'bg-line'}`}
          >
            <span aria-hidden className={`absolute left-0 top-1 size-5 rounded-full bg-bg transition-transform ${includeResume && hasResume ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
        </div>
        {includeResume && hasResume && (
          <p className="text-sm text-muted">Reminder: resume details are sent to Google&apos;s AI (Gemini) to write and mark these questions.</p>
        )}
      </section>

      <section className="card space-y-5">
        <Segmented
          name="when"
          label="When"
          value={when}
          onChange={setWhen}
          options={[{ value: 'now', label: 'Start now' }, { value: 'later', label: 'Schedule for later' }]}
        />
        {when === 'later' && (
          <Field id="scheduledFor" label="Date and time" error={fields.scheduledFor}>
            <input id="scheduledFor" type="datetime-local" className="input" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} />
          </Field>
        )}
      </section>

      <button type="submit" className="btn btn-primary w-full sm:w-auto" disabled={busy}>
        {busy ? (
          <Spinner label="Writing your questions… (10–30 seconds)" />
        ) : when === 'now' ? (
          <><Play className="size-4" aria-hidden /> Create and start</>
        ) : (
          <><CalendarClock className="size-4" aria-hidden /> Schedule interview</>
        )}
      </button>
    </form>
  );
}
