// ============================================================
// lib/scoring.ts
// The PURE scoring code. No database, no AI, no network: numbers in, numbers out.
// Gemini only suggests points per rubric key point; THIS file decides the final score.
// That is why a strange AI reply can never produce an impossible score.
// Every function here has unit tests in tests/scoring.test.ts.
// ============================================================

import {
  FACTUAL_ERROR_PENALTY,
  MAX_FACTUAL_ERROR_PENALTY,
  PASS_MARK_BASE,
  PASS_MARK_DIFFICULTY_ADJUST,
  type Difficulty,
  type Seniority,
} from './config';

export type RubricPoint = { id: string; point: string; weight: number };
export type PointResult = 'covered' | 'partial' | 'missing';

// What Gemini sends back for each key point (already checked by Zod).
export type AiKeyPoint = { id: string; result: PointResult; pointsAwarded: number; evidence: string };

// What we store after checking: the rubric point plus the clamped award.
export type CheckedKeyPoint = {
  id: string;
  point: string;
  weight: number;
  result: PointResult;
  pointsAwarded: number;
  evidence: string;
};

// Keep a number between a lowest and highest value.
export function clamp(value: number, min: number, max: number): number {
  if (Number.isNaN(value)) return min;
  return Math.min(max, Math.max(min, value));
}

// Match the AI's awards to OUR saved rubric, by id.
// - Points the AI forgot are treated as "missing" with 0 points.
// - Points the AI invented (ids not in our rubric) are ignored.
// - Each award is clamped between 0 and that point's weight.
export function checkAwards(rubric: RubricPoint[], aiPoints: AiKeyPoint[]): CheckedKeyPoint[] {
  return rubric.map((r) => {
    const ai = aiPoints.find((p) => p.id === r.id);
    if (!ai) {
      return { ...r, result: 'missing', pointsAwarded: 0, evidence: '' };
    }
    const awarded = Math.round(clamp(ai.pointsAwarded, 0, r.weight));
    return { ...r, result: ai.result, pointsAwarded: awarded, evidence: ai.evidence };
  });
}

// 10 points per factual error, never more than 30 in total.
export function factualErrorPenalty(errorCount: number): number {
  return Math.min(Math.max(0, errorCount) * FACTUAL_ERROR_PENALTY, MAX_FACTUAL_ERROR_PENALTY);
}

// The final score for one answer: sum of the checked awards minus the penalty, kept in 0..100.
export function questionScore(checked: CheckedKeyPoint[], factualErrorCount: number): number {
  const sum = checked.reduce((total, p) => total + p.pointsAwarded, 0);
  return Math.round(clamp(sum - factualErrorPenalty(factualErrorCount), 0, 100));
}

// True when an answer is empty or just "I don't know" (scored 0 without calling the AI).
export function isEmptyAnswer(answer: string | undefined | null): boolean {
  const text = (answer ?? '').trim().toLowerCase().replace(/[.!?\s]+$/g, '');
  if (text.length < 3) return true;
  return /^(i\s*(do\s*not|don'?t|dont)\s*know|idk|no\s*idea|not\s*sure|pass|skip|n\/?a|nothing|no\s*answer)$/.test(text);
}

// Overall score = the average of the question scores, rounded. No questions = 0.
export function overallScore(scores: number[]): number {
  if (scores.length === 0) return 0;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round(clamp(avg, 0, 100));
}

// Pass mark: base by seniority, plus or minus by difficulty.
export function passMark(seniority: Seniority, difficulty: Difficulty): number {
  return clamp(PASS_MARK_BASE[seniority] + PASS_MARK_DIFFICULTY_ADJUST[difficulty], 0, 100);
}

export type Verdict = 'meets' | 'not_yet';

export function verdict(overall: number, mark: number): Verdict {
  return overall >= mark ? 'meets' : 'not_yet';
}

export function verdictLabel(v: Verdict): string {
  return v === 'meets' ? 'Meets expectation' : 'Does not meet expectation yet';
}

// Top 2 strengths and top 2 things to practise, taken from the rubric results only
// (not from AI opinion). Key points with the same wording are grouped together.
// - Practise: the points with the most weight missed (partial counts as half missed).
// - Strengths: the points with the most weight fully covered.
export function summarize(allPoints: CheckedKeyPoint[]): { strengths: string[]; practise: string[] } {
  const groups = new Map<string, { label: string; missed: number; covered: number }>();
  for (const p of allPoints) {
    const key = p.point.trim().toLowerCase();
    const g = groups.get(key) ?? { label: p.point.trim(), missed: 0, covered: 0 };
    if (p.result === 'missing') g.missed += p.weight;
    if (p.result === 'partial') g.missed += p.weight / 2;
    if (p.result === 'covered') g.covered += p.weight;
    groups.set(key, g);
  }
  const list = [...groups.values()];
  const practise = list
    .filter((g) => g.missed > 0)
    .sort((a, b) => b.missed - a.missed)
    .slice(0, 2)
    .map((g) => g.label);
  const strengths = list
    .filter((g) => g.covered > 0)
    .sort((a, b) => b.covered - a.covered)
    .slice(0, 2)
    .map((g) => g.label);
  return { strengths, practise };
}

// ---------- MCQ ----------

export type McqAnswer = { correctIndex: number; chosenIndex: number | null; topic: string };
export type TopicScore = { topic: string; correct: number; total: number; percent: number };

// MCQ score = correct / total x 100, plus the same per topic tag.
export function mcqScore(questions: McqAnswer[]): { score: number; correct: number; total: number; topicScores: TopicScore[] } {
  const total = questions.length;
  const correct = questions.filter((q) => q.chosenIndex === q.correctIndex).length;
  const byTopic = new Map<string, TopicScore>();
  for (const q of questions) {
    const t = byTopic.get(q.topic) ?? { topic: q.topic, correct: 0, total: 0, percent: 0 };
    t.total += 1;
    if (q.chosenIndex === q.correctIndex) t.correct += 1;
    byTopic.set(q.topic, t);
  }
  const topicScores = [...byTopic.values()]
    .map((t) => ({ ...t, percent: Math.round((t.correct / t.total) * 100) }))
    .sort((a, b) => a.percent - b.percent); // weakest topics first
  return { score: total === 0 ? 0 : Math.round((correct / total) * 100), correct, total, topicScores };
}

// ---------- Question generation helpers ----------

// Make rubric weights add up to exactly 100, keeping their proportions.
// Example: weights 50, 30, 30 (=110) become 45, 27, 28.
export function normalizeWeights<T extends { weight: number }>(points: T[]): T[] {
  if (points.length === 0) return [];
  const total = points.reduce((sum, p) => sum + Math.max(0, p.weight), 0);
  const scaled = points.map((p) => ({
    ...p,
    weight: total > 0 ? Math.max(1, Math.round((Math.max(0, p.weight) / total) * 100)) : Math.round(100 / points.length),
  }));
  // Fix rounding so the sum is exactly 100 (adjust the largest point).
  const diff = 100 - scaled.reduce((sum, p) => sum + p.weight, 0);
  const largest = scaled.reduce((best, p, i) => (p.weight > scaled[best].weight ? i : best), 0);
  scaled[largest].weight += diff;
  return scaled;
}

// How many domain and resume questions to ask.
// About 80% domain / 20% resume; at least 1 resume question when there are 5 or more;
// for 3-4 questions exactly 1 resume question; none when the switch is off or there is no resume.
export function questionMix(total: number, includeResume: boolean, resumeShare = 0.2): { domain: number; resume: number } {
  if (!includeResume || total < 3) return { domain: total, resume: 0 };
  const resume = total < 5 ? 1 : Math.max(1, Math.round(total * resumeShare));
  return { domain: total - resume, resume };
}
