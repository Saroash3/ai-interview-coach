'use client';
// FAKE checkout. There are no card fields on purpose: this only flips the plan in our database.
import { BadgeCheck, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/client';
import { Alert, Spinner } from './ui';

export function DemoCheckout({ loggedIn, plan, price }: { loggedIn: boolean; plan: 'free' | 'pro' | null; price: number }) {
  const router = useRouter();
  const [step, setStep] = useState<'idle' | 'confirm' | 'done'>('idle');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function setPlan(next: 'free' | 'pro') {
    setBusy(true);
    setError('');
    const res = await api('/api/billing/checkout', { body: { plan: next } });
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setStep(next === 'pro' ? 'done' : 'idle');
    router.refresh();
  }

  if (!loggedIn) return <Link href="/signup" className="btn btn-primary w-full">Sign up to upgrade</Link>;
  if (plan === 'pro' && step !== 'done') {
    return (
      <div className="space-y-3">
        <p className="flex items-center gap-2 text-sm text-success"><BadgeCheck className="size-4" aria-hidden /> You are on Pro (demo).</p>
        <button className="btn btn-secondary w-full" disabled={busy} onClick={() => setPlan('free')}>Switch back to Free</button>
      </div>
    );
  }
  if (step === 'done') return <Alert tone="success" title="You are on Pro (demo)">No money was charged. Enjoy unlimited interviews.</Alert>;
  if (step === 'idle') return <button className="btn btn-primary w-full" onClick={() => setStep('confirm')}>Upgrade to Pro</button>;

  return (
    <div className="space-y-4 rounded-xl border border-warning/40 bg-warning-bg p-4" role="dialog" aria-labelledby="demo-h">
      <p id="demo-h" className="flex items-center gap-2 font-semibold text-warning"><ShieldCheck className="size-4" aria-hidden /> Demo checkout — no real payment</p>
      <p className="text-sm text-fg/90">
        This is a university prototype. We do not take card details and nothing is charged. Confirming just switches your account to
        Pro (Rs {price.toLocaleString('en-PK')}/month in the real product).
      </p>
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-primary" disabled={busy} onClick={() => setPlan('pro')}>{busy ? <Spinner label="Upgrading…" /> : 'Confirm demo upgrade'}</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => setStep('idle')}>Cancel</button>
      </div>
    </div>
  );
}
