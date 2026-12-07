// /about — how scoring works, in plain English. Numbers come from lib/config.ts so they never go out of date.
import type { Metadata } from 'next';
import { PageHeader } from '@/components/ui';
import { FACTUAL_ERROR_PENALTY, MAX_FACTUAL_ERROR_PENALTY, PASS_MARK_BASE, PASS_MARK_DIFFICULTY_ADJUST, RESUME_RUBRIC } from '@/lib/config';

export const metadata: Metadata = { title: 'How scoring works' };

const SECTIONS = [
  {
    title: '1. A checklist is written before you answer',
    body: `When you create an interview, the AI writes each question together with a checklist of 3 to 5 key points a good answer should mention. Each point has a weight, and the weights add up to 100. The checklist is saved and never changes afterwards, so the target cannot move after you answer.`,
  },
  {
    title: '2. Each answer is marked on its own',
    body: `Only the question, its checklist and your answer are sent to the AI — never your other answers. For each point it says "covered" (full weight), "partly" (about half) or "missing" (0), and it must quote the words from your answer that earned the points.`,
  },
  {
    title: '3. Our code does the maths, not the AI',
    body: `We do not trust the AI's own total. Our code checks every award is between 0 and that point's weight, then adds them up. Clear technical mistakes cost ${FACTUAL_ERROR_PENALTY} points each, at most ${MAX_FACTUAL_ERROR_PENALTY}. The score stays between 0 and 100. An empty answer or "I don't know" scores 0 without asking the AI.`,
  },
  {
    title: '4. Your overall score and the pass mark',
    body: `Your overall score is the average of all question scores. The pass mark depends on the level: Junior ${PASS_MARK_BASE.junior}, Mid ${PASS_MARK_BASE.mid}, Senior ${PASS_MARK_BASE.senior}. Hard interviews add ${PASS_MARK_DIFFICULTY_ADJUST.hard}, Easy ones subtract ${Math.abs(PASS_MARK_DIFFICULTY_ADJUST.easy)}. At or above the mark you "meet the bar"; below it, "not yet".`,
  },
  {
    title: '5. Questions about your resume',
    body: `These use a fixed checklist: ${RESUME_RUBRIC.map((r) => `${r.point.toLowerCase()} (${r.weight})`).join(', ')}. We cannot check whether your claims are true, so there are no factual-error penalties, and the model answer only uses facts from your saved resume.`,
  },
  {
    title: '6. Strengths and things to practise',
    body: `The two strengths and two things to practise on your result are worked out by our code from the checklist results — the points you covered fully, and the ones you missed most — not from the AI's opinion.`,
  },
  {
    title: '7. MCQ tests',
    body: `Score = correct answers ÷ total × 100, plus a score for each topic. The correct answers stay on our server until you submit, so they cannot be seen in the browser.`,
  },
  {
    title: 'Honest limits',
    body: `AI marking is not perfect. We fix a random seed, keep the AI's thinking low and give it strict rules, and we tested how stable scores are by marking the same answers several times (see our project report). The same answer can still occasionally score a few points differently. Use the score as practice feedback, not as a hiring decision. There is no timer: take the time you need, and cover the key ideas clearly.`,
  },
];

export default function AboutPage() {
  return (
    <div className="container-page max-w-3xl py-10">
      <PageHeader title="How scoring works" subtitle="No black box. Here is exactly how a score is made." />
      <div className="space-y-4">
        {SECTIONS.map((s) => (
          <section key={s.title} className="card">
            <h2 className="font-semibold">{s.title}</h2>
            <p className="mt-2 text-muted">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
