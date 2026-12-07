// Small shared pieces of UI. Status is always shown with an icon AND words, never colour alone.
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE: Record<Tone, { box: string; icon: LucideIcon }> = {
  success: { box: 'border-success/40 bg-success-bg text-success', icon: CheckCircle2 },
  warning: { box: 'border-warning/40 bg-warning-bg text-warning', icon: AlertTriangle },
  danger: { box: 'border-danger/40 bg-danger-bg text-danger', icon: XCircle },
  info: { box: 'border-info/40 bg-info-bg text-info', icon: Info },
  neutral: { box: 'border-line-soft bg-surface-alt text-muted', icon: Info },
};

export function Badge({ tone = 'neutral', icon, children }: { tone?: Tone; icon?: LucideIcon; children: ReactNode }) {
  const Icon = icon ?? TONE[tone].icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE[tone].box}`}>
      <Icon className="size-3.5" aria-hidden />
      {children}
    </span>
  );
}

export function Alert({ tone = 'info', title, children }: { tone?: Tone; title?: string; children: ReactNode }) {
  const Icon = TONE[tone].icon;
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className={`flex gap-3 rounded-xl border p-4 text-sm ${TONE[tone].box}`}>
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="text-fg">
        {title && <p className="font-semibold">{title}</p>}
        <div className="text-fg/90">{children}</div>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, href, cta }: { icon: LucideIcon; title: string; text: string; href?: string; cta?: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-line-soft px-6 py-10 text-center">
      <Icon className="size-8 text-muted" aria-hidden />
      <p className="mt-3 font-semibold">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{text}</p>
      {href && cta && (
        <Link href={href} className="btn btn-secondary mt-4">
          {cta}
        </Link>
      )}
    </div>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-muted" role="status">
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {label}
    </span>
  );
}

// A 0..100 score with a bar. Tone by pass mark when given.
export function ScoreBar({ score, mark }: { score: number; mark?: number }) {
  const tone = mark === undefined ? 'bg-primary' : score >= mark ? 'bg-success' : 'bg-warning';
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-surface-alt" aria-hidden>
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(2, Math.min(100, score))}%` }} />
    </div>
  );
}

export function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="hint">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
