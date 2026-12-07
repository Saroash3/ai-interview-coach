'use client';
// User-testing log: the team writes down what each tester tried, what went wrong, and what we fixed.
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client';
import { Alert, Field } from './ui';

const EMPTY = { interviewerName: '', whatTheyTried: '', whatWentWrong: '', whatWeFixed: '' };

export function FeedbackForm() {
  const router = useRouter();
  const [v, setV] = useState(EMPTY);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const res = await api('/api/feedback', { body: v });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      setFields(res.fields ?? {});
      return;
    }
    setV(EMPTY);
    setFields({});
    router.refresh();
  }

  const set = (k: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  return (
    <form onSubmit={submit} className="card space-y-4" noValidate>
      <h2 className="font-semibold">Add a test session</h2>
      {error && <Alert tone="danger">{error}</Alert>}
      <Field id="fb-name" label="Tester (first name or alias only)" error={fields.interviewerName}>
        <input id="fb-name" className="input" value={v.interviewerName} onChange={set('interviewerName')} />
      </Field>
      <Field id="fb-tried" label="What they tried" error={fields.whatTheyTried}>
        <textarea id="fb-tried" className="input min-h-20 text-sm" value={v.whatTheyTried} onChange={set('whatTheyTried')} />
      </Field>
      <Field id="fb-wrong" label="What went wrong">
        <textarea id="fb-wrong" className="input min-h-20 text-sm" value={v.whatWentWrong} onChange={set('whatWentWrong')} />
      </Field>
      <Field id="fb-fixed" label="What we fixed">
        <textarea id="fb-fixed" className="input min-h-20 text-sm" value={v.whatWeFixed} onChange={set('whatWeFixed')} />
      </Field>
      <button className="btn btn-primary" disabled={busy}>Save entry</button>
    </form>
  );
}
