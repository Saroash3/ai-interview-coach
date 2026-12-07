// Home page (/): what the app does, for visitors who are not logged in.
import { ArrowRight, CheckCircle2, ClipboardCheck, FileText, ListChecks, Mic, Scale, Timer } from 'lucide-react';
import Link from 'next/link';
import { getCurrentUser } from '@/lib/auth';

const STEPS = [
  { icon: FileText, title: 'Add your resume', text: 'Upload a PDF or paste the text. You check what the AI read before anything is saved.' },
  { icon: Timer, title: 'Pick the interview', text: 'Job title, domain, level, difficulty and a length from 30 seconds to 5 minutes.' },
  { icon: Mic, title: 'Answer against the clock', text: 'Type or speak each answer. When time runs out, it is submitted for you.' },
  { icon: ClipboardCheck, title: 'See an honest score', text: 'Every answer is marked against a fixed checklist, with a model answer to learn from.' },
];

const FEATURES = [
  { icon: Scale, title: 'Rubric-based, not vibes', text: 'Each question gets a checklist of key points before you answer. Points are added up by our code, not guessed by the AI.' },
  { icon: ListChecks, title: 'MCQ screening tests', text: '5 to 20 questions like real company screeners, with per-topic scores so you know what to revise.' },
  { icon: FileText, title: 'Questions about your own work', text: 'About one in five questions asks you to explain a project or job from your resume.' },
];

export default async function Home() {
  const user = await getCurrentUser().catch(() => null);
  const start = user ? '/interviews/new' : '/signup';

  return (
    <>
      <section className="container-page grid gap-12 py-16 sm:py-24 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div>
          <p className="chip mb-5 text-accent">
            <CheckCircle2 className="size-3.5" aria-hidden /> For tech job seekers
          </p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-balance sm:text-5xl">
            Practise the interview <span className="text-primary">before</span> the interview.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Realistic technical questions for your role and level, read out loud like a real interviewer, scored against a clear checklist so you
            know exactly what to improve.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={start} className="btn btn-primary">
              Start a free mock interview <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link href="/about" className="btn btn-secondary">How scoring works</Link>
          </div>
          <p className="mt-4 text-sm text-muted">Free plan: 2 interviews a month. No card needed.</p>
        </div>

        {/* A sample result card (made-up data) to show what users get */}
        <div className="card relative" aria-label="Example result">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted">Frontend Developer · Mid · Medium</p>
              <p className="mt-1 font-semibold">Example result</p>
            </div>
            <div className="text-right">
              <p className="font-mono text-4xl font-bold text-primary">72</p>
              <p className="text-xs text-muted">pass mark 65</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {[
              { p: 'Explains what the virtual DOM is', r: 'Covered', t: 'text-success' },
              { p: 'Mentions keys in lists', r: 'Partly', t: 'text-warning' },
              { p: 'Gives a re-render example', r: 'Missing', t: 'text-danger' },
            ].map((k) => (
              <div key={k.p} className="flex items-center justify-between gap-3 rounded-xl bg-surface-alt px-4 py-3 text-sm">
                <span>{k.p}</span>
                <span className={`shrink-0 font-semibold ${k.t}`}>{k.r}</span>
              </div>
            ))}
          </div>
          <p className="mt-5 rounded-xl border border-success/40 bg-success-bg px-4 py-3 text-sm">
            <CheckCircle2 className="mr-1.5 inline size-4 text-success" aria-hidden />
            Meets the bar for this level
          </p>
        </div>
      </section>

      <section className="border-y border-line-soft bg-surface py-16">
        <div className="container-page">
          <h2 className="text-2xl font-bold">How it works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border border-line-soft bg-bg p-5">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-lg bg-surface-alt text-primary">
                    <s.icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-mono text-sm text-muted">Step {i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold">{s.title}</h3>
                <p className="mt-1 text-sm text-muted">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="grid gap-6 md:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card">
              <f.icon className="size-6 text-accent" aria-hidden />
              <h3 className="mt-4 font-semibold">{f.title}</h3>
              <p className="mt-2 text-sm text-muted">{f.text}</p>
            </div>
          ))}
        </div>
        <div className="card mt-10 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold">Ready for a 3-minute practice round?</h2>
            <p className="mt-1 text-muted">Most people finish their first interview in under five minutes.</p>
          </div>
          <Link href={start} className="btn btn-primary">
            Get started <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  );
}
