'use client';
// One form for both sign up and log in.
import { Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client';
import { Alert, Field } from './ui';

export function AuthForm({ mode }: { mode: 'signup' | 'login' }) {
  const router = useRouter();
  const [values, setValues] = useState({ name: '', email: '', password: '' });
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setFields({});
    const body = mode === 'signup' ? values : { email: values.email, password: values.password };
    const res = await api(`/api/auth/${mode}`, { body });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      setFields(res.fields ?? {});
      return;
    }
    router.push('/dashboard');
    router.refresh();
  }

  const set = (k: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) => setValues({ ...values, [k]: e.target.value });

  return (
    <form onSubmit={submit} className="card space-y-5" noValidate>
      {error && <Alert tone="danger">{error}</Alert>}
      {mode === 'signup' && (
        <Field id="name" label="Your name" error={fields.name}>
          <input id="name" className="input" autoComplete="name" value={values.name} onChange={set('name')} required aria-invalid={!!fields.name} />
        </Field>
      )}
      <Field id="email" label="Email" error={fields.email}>
        <input id="email" type="email" className="input" autoComplete="email" value={values.email} onChange={set('email')} required aria-invalid={!!fields.email} />
      </Field>
      <Field id="password" label="Password" hint={mode === 'signup' ? 'At least 8 characters.' : undefined} error={fields.password}>
        <div className="relative">
          <input
            id="password"
            type={show ? 'text' : 'password'}
            className="input pr-12"
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            value={values.password}
            onChange={set('password')}
            required
            aria-invalid={!!fields.password}
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center text-muted hover:text-fg"
            aria-label={show ? 'Hide password' : 'Show password'}
          >
            {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        </div>
      </Field>
      <button type="submit" className="btn btn-primary w-full" disabled={busy}>
        {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Log in'}
      </button>
      <p className="text-center text-sm text-muted">
        {mode === 'signup' ? (
          <>Already have an account? <Link href="/login" className="font-semibold text-primary hover:underline">Log in</Link></>
        ) : (
          <>New here? <Link href="/signup" className="font-semibold text-primary hover:underline">Create an account</Link></>
        )}
      </p>
    </form>
  );
}
