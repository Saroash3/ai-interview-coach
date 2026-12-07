// /pricing — Free and Pro plans. Payments are SIMULATED (demo only).
import { Check } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { DemoCheckout } from '@/components/DemoCheckout';
import { Alert, PageHeader } from '@/components/ui';
import { getCurrentUser } from '@/lib/auth';
import { FREE_INTERVIEWS_PER_MONTH, PRO_PRICE_RS } from '@/lib/config';

export const metadata: Metadata = { title: 'Pricing' };

const FREE = [`${FREE_INTERVIEWS_PER_MONTH} mock interviews a month`, 'Unlimited MCQ tests', 'Rubric-based scores and model answers', 'Progress dashboard'];
const PRO = ['Unlimited mock interviews', 'Everything in Free', 'Priority on new features'];

export default async function PricingPage() {
  const user = await getCurrentUser().catch(() => null);
  return (
    <div className="container-page max-w-4xl py-10">
      <PageHeader title="Pricing" subtitle="Simple plans in Pakistani rupees." />
      <Alert tone="warning" title="Demo only">Payments are simulated for this university prototype. No real payment is taken and no card details are ever asked for.</Alert>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="card flex flex-col">
          <h2 className="text-lg font-semibold">Free</h2>
          <p className="mt-3"><span className="font-mono text-4xl font-bold">Rs 0</span></p>
          <ul className="mt-6 flex-1 space-y-2 text-sm">
            {FREE.map((f) => <li key={f} className="flex gap-2"><Check className="size-4 shrink-0 text-success" aria-hidden />{f}</li>)}
          </ul>
          <div className="mt-6">
            {user ? <p className="text-sm text-muted">{user.plan === 'free' ? 'Your current plan.' : 'Included.'}</p> : <Link href="/signup" className="btn btn-secondary w-full">Start free</Link>}
          </div>
        </section>

        <section className="card flex flex-col border-primary/60">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Pro</h2>
            <span className="chip text-primary">Most popular</span>
          </div>
          <p className="mt-3"><span className="font-mono text-4xl font-bold">Rs {PRO_PRICE_RS.toLocaleString('en-PK')}</span><span className="text-muted"> / month</span></p>
          <ul className="mt-6 flex-1 space-y-2 text-sm">
            {PRO.map((f) => <li key={f} className="flex gap-2"><Check className="size-4 shrink-0 text-success" aria-hidden />{f}</li>)}
          </ul>
          <div className="mt-6">
            {user?.role === 'admin' ? (
              <p className="text-sm text-muted">Included with your admin account. No payment needed.</p>
            ) : (
              <DemoCheckout loggedIn={!!user} plan={user?.plan ?? null} price={PRO_PRICE_RS} />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
