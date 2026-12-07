'use client';
// /mcq/new form.
import { ListChecks } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client';
import { DomainSelect } from './DomainSelect';
import { DIFFICULTIES, MCQ_QUESTION_COUNTS, MCQ_SECONDS_PER_QUESTION, SENIORITIES, type Difficulty, type Domain, type Seniority } from '@/lib/config';
import { titleCase } from '@/lib/format';
import { Segmented } from './Segmented';
import { Alert, Field, Spinner } from './ui';

export function McqSetupForm() {
  const router = useRouter();
  const [domain, setDomain] = useState<Domain>('Frontend');
  const [seniority, setSeniority] = useState<Seniority>('junior');
  const [difficulty, setDifficulty] = useState<Difficulty>('medium');
  const [count, setCount] = useState('10');
  const [timed, setTimed] = useState<'no' | 'yes'>('no');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await api<{ id: string }>('/api/mcq', { body: { domain, seniority, difficulty, questionCount: Number(count), timed: timed === 'yes' } });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    router.push(`/mcq/${res.data.id}`);
  }

  return (
    <form onSubmit={submit} className="card space-y-5">
      {error && <Alert tone="danger">{error}</Alert>}
      <Field id="mcq-domain" label="Domain">
        <DomainSelect id="mcq-domain" value={domain} onChange={setDomain} />
      </Field>
      <Segmented name="m-sen" label="Level" value={seniority} onChange={setSeniority} options={SENIORITIES.map((s) => ({ value: s, label: titleCase(s) }))} />
      <Segmented name="m-diff" label="Difficulty" value={difficulty} onChange={setDifficulty} options={DIFFICULTIES.map((d) => ({ value: d, label: titleCase(d) }))} />
      <Segmented name="m-count" label="Questions" value={count} onChange={setCount} options={MCQ_QUESTION_COUNTS.map((c) => ({ value: String(c), label: String(c) }))} />
      <Segmented
        name="m-timed"
        label="Timer"
        value={timed}
        onChange={setTimed}
        options={[
          { value: 'no', label: 'No timer' },
          { value: 'yes', label: 'Timed', hint: `${Math.round((Number(count) * MCQ_SECONDS_PER_QUESTION) / 60)} min` },
        ]}
      />
      <button className="btn btn-primary" disabled={busy}>
        {busy ? <Spinner label="Writing your test… (10–30 seconds)" /> : <><ListChecks className="size-4" aria-hidden /> Start test</>}
      </button>
    </form>
  );
}
