// ============================================================
// lib/stats.ts
// Numbers for the dashboard: upcoming interviews, recent results,
// the score-over-time chart, and best / weakest topics.
// ============================================================

import { connectDb } from './db';
import { Interview } from './models/Interview';
import { McqTest } from './models/McqTest';

/* eslint-disable @typescript-eslint/no-explicit-any */

export type ChartPoint = { date: string; score: number; kind: 'interview' | 'mcq'; label: string };
export type TopicStat = { topic: string; percent: number; total: number };

export async function getStats(userId: string) {
  await connectDb();
  const [interviews, tests] = await Promise.all([
    Interview.find({ userId }).sort({ createdAt: -1 }).limit(200).select('-questions.rubric -questions.grading -questions.answer').lean<any[]>(),
    McqTest.find({ userId, status: 'submitted' }).sort({ submittedAt: -1 }).limit(200).select('-questions').lean<any[]>(),
  ]);

  const upcoming = interviews
    .filter((i) => i.status !== 'completed')
    .sort((a, b) => +new Date(a.scheduledFor) - +new Date(b.scheduledFor))
    .map((i) => ({ id: String(i._id), jobTitle: i.jobTitle, domain: i.domain, scheduledFor: i.scheduledFor, status: i.status, questionCount: i.questionCount as number }));

  const done = interviews.filter((i) => i.status === 'completed');
  const recent = [
    ...done.map((i) => ({ id: String(i._id), kind: 'interview' as const, title: i.jobTitle, date: i.completedAt ?? i.createdAt, score: i.overallScore ?? null, verdict: i.verdict ?? null })),
    ...tests.map((t) => ({ id: String(t._id), kind: 'mcq' as const, title: `${t.domain} MCQ test`, date: t.submittedAt, score: t.score ?? null, verdict: null })),
  ]
    .sort((a, b) => +new Date(b.date) - +new Date(a.date))
    .slice(0, 6);

  const chart: ChartPoint[] = [
    ...done.filter((i) => typeof i.overallScore === 'number').map((i) => ({ date: new Date(i.completedAt ?? i.createdAt).toISOString(), score: i.overallScore, kind: 'interview' as const, label: i.jobTitle })),
    ...tests.map((t) => ({ date: new Date(t.submittedAt).toISOString(), score: t.score, kind: 'mcq' as const, label: `${t.domain} MCQ` })),
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-20);

  // Topics come from MCQ results (each question has a topic tag).
  const byTopic = new Map<string, { correct: number; total: number }>();
  for (const t of tests) {
    for (const s of t.topicScores ?? []) {
      const key = String(s.topic);
      const cur = byTopic.get(key) ?? { correct: 0, total: 0 };
      cur.correct += s.correct;
      cur.total += s.total;
      byTopic.set(key, cur);
    }
  }
  const topics: TopicStat[] = [...byTopic.entries()].map(([topic, v]) => ({ topic, total: v.total, percent: Math.round((v.correct / v.total) * 100) }));
  const best = [...topics].sort((a, b) => b.percent - a.percent || b.total - a.total).slice(0, 3);
  const weakest = [...topics].sort((a, b) => a.percent - b.percent || b.total - a.total).filter((t) => !best.includes(t) || t.percent < 60).slice(0, 3);

  // Things to practise from interviews (rubric points missed most often).
  const practiseCount = new Map<string, number>();
  for (const i of done) for (const p of i.summary?.practise ?? []) practiseCount.set(p, (practiseCount.get(p) ?? 0) + 1);
  const practise = [...practiseCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([p]) => p);

  const scores = chart.map((c) => c.score);
  return {
    counts: { interviews: done.length, tests: tests.length, average: scores.length ? Math.round(scores.reduce((s, x) => s + x, 0) / scores.length) : null },
    upcoming,
    recent,
    chart,
    best,
    weakest,
    practise,
  };
}
export type Stats = Awaited<ReturnType<typeof getStats>>;
