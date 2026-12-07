// Unit tests for the pure scoring code (no AI, no database).
import { describe, expect, it } from 'vitest';
import {
  checkAwards, clamp, factualErrorPenalty, isEmptyAnswer, mcqScore, normalizeWeights, overallScore,
  passMark, questionMix, questionScore, summarize, verdict, type RubricPoint,
} from '@/lib/scoring';
import { INTERVIEW_QUESTION_COUNTS } from '@/lib/config';

const rubric: RubricPoint[] = [
  { id: 'k1', point: 'Point one', weight: 50 },
  { id: 'k2', point: 'Point two', weight: 30 },
  { id: 'k3', point: 'Point three', weight: 20 },
];

describe('clamp', () => {
  it('keeps numbers inside the range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(99, 0, 10)).toBe(10);
    expect(clamp(NaN, 0, 10)).toBe(0);
  });
});

describe('checkAwards', () => {
  it('clamps awards above the weight and below zero', () => {
    const out = checkAwards(rubric, [
      { id: 'k1', result: 'covered', pointsAwarded: 80, evidence: 'a' },
      { id: 'k2', result: 'missing', pointsAwarded: -10, evidence: '' },
      { id: 'k3', result: 'partial', pointsAwarded: 10, evidence: 'b' },
    ]);
    expect(out.map((p) => p.pointsAwarded)).toEqual([50, 0, 10]);
  });
  it('treats points the AI forgot as missing and ignores invented ids', () => {
    const out = checkAwards(rubric, [
      { id: 'k1', result: 'covered', pointsAwarded: 50, evidence: 'a' },
      { id: 'k99', result: 'covered', pointsAwarded: 100, evidence: 'fake' },
    ]);
    expect(out).toHaveLength(3);
    expect(out[1]).toMatchObject({ id: 'k2', result: 'missing', pointsAwarded: 0 });
    expect(out.reduce((s, p) => s + p.pointsAwarded, 0)).toBe(50);
  });
});

describe('questionScore and penalties', () => {
  const allCovered = checkAwards(rubric, rubric.map((r) => ({ id: r.id, result: 'covered' as const, pointsAwarded: r.weight, evidence: 'x' })));
  it('sums the checked awards', () => {
    expect(questionScore(allCovered, 0)).toBe(100);
  });
  it('takes 10 per factual error, at most 30', () => {
    expect(factualErrorPenalty(0)).toBe(0);
    expect(factualErrorPenalty(2)).toBe(20);
    expect(factualErrorPenalty(7)).toBe(30);
    expect(questionScore(allCovered, 2)).toBe(80);
    expect(questionScore(allCovered, 5)).toBe(70);
  });
  it('never goes below 0', () => {
    const low = checkAwards(rubric, [{ id: 'k3', result: 'partial', pointsAwarded: 10, evidence: '' }]);
    expect(questionScore(low, 3)).toBe(0);
  });
});

describe('isEmptyAnswer', () => {
  it.each(['', '   ', 'ok', "I don't know", 'i dont know.', 'IDK', 'no idea', 'pass', 'skip', 'N/A'])('"%s" counts as empty', (a) => {
    expect(isEmptyAnswer(a)).toBe(true);
  });
  it('real answers are not empty', () => {
    expect(isEmptyAnswer('Closures keep access to outer variables.')).toBe(false);
    expect(isEmptyAnswer("I don't know the exact name, but it caches results")).toBe(false);
  });
});

describe('overall score, pass mark and verdict', () => {
  it('averages question scores', () => {
    expect(overallScore([100, 50, 0])).toBe(50);
    expect(overallScore([])).toBe(0);
  });
  it('uses the pass marks from the brief', () => {
    expect(passMark('junior', 'medium')).toBe(55);
    expect(passMark('mid', 'medium')).toBe(65);
    expect(passMark('senior', 'medium')).toBe(75);
    expect(passMark('senior', 'hard')).toBe(80);
    expect(passMark('junior', 'easy')).toBe(50);
  });
  it('meets the bar at exactly the pass mark', () => {
    expect(verdict(65, 65)).toBe('meets');
    expect(verdict(64, 65)).toBe('not_yet');
  });
});

describe('summarize', () => {
  it('picks strengths from covered points and practise from missed ones', () => {
    const s = summarize([
      { id: 'k1', point: 'Explains scope', weight: 40, result: 'covered', pointsAwarded: 40, evidence: '' },
      { id: 'k2', point: 'Gives an example', weight: 30, result: 'missing', pointsAwarded: 0, evidence: '' },
      { id: 'k3', point: 'Mentions hoisting', weight: 30, result: 'partial', pointsAwarded: 15, evidence: '' },
      { id: 'k1', point: 'explains scope', weight: 20, result: 'covered', pointsAwarded: 20, evidence: '' },
    ]);
    expect(s.strengths[0]).toBe('Explains scope');
    expect(s.practise).toEqual(['Gives an example', 'Mentions hoisting']);
  });
});

describe('mcqScore', () => {
  it('scores correct/total and per topic, weakest first', () => {
    const r = mcqScore([
      { correctIndex: 0, chosenIndex: 0, topic: 'CSS' },
      { correctIndex: 1, chosenIndex: 2, topic: 'CSS' },
      { correctIndex: 3, chosenIndex: 3, topic: 'HTTP' },
      { correctIndex: 2, chosenIndex: null, topic: 'React' },
    ]);
    expect(r.score).toBe(50);
    expect(r.correct).toBe(2);
    expect(r.topicScores.map((t) => t.topic)).toEqual(['React', 'CSS', 'HTTP']);
    expect(r.topicScores[1].percent).toBe(50);
  });
});

describe('question count and mix', () => {
  it('every offered count still gets at least one domain question', () => {
    for (const n of INTERVIEW_QUESTION_COUNTS) {
      const mix = questionMix(n, true);
      expect(mix.domain + mix.resume).toBe(n);
      expect(mix.domain).toBeGreaterThanOrEqual(1);
    }
  });
  it('mixes about 80/20 with the brief’s minimums', () => {
    expect(questionMix(3, true)).toEqual({ domain: 2, resume: 1 });
    expect(questionMix(6, true)).toEqual({ domain: 5, resume: 1 });
    expect(questionMix(30, true)).toEqual({ domain: 24, resume: 6 });
    expect(questionMix(6, false)).toEqual({ domain: 6, resume: 0 });
  });
});

describe('normalizeWeights', () => {
  it('always adds up to 100', () => {
    for (const ws of [[50, 30, 30], [1, 1, 1], [33, 33, 33], [10], [0, 0]]) {
      const out = normalizeWeights(ws.map((weight) => ({ weight })));
      expect(out.reduce((s, p) => s + p.weight, 0)).toBe(100);
    }
  });
});

describe('AI error classification (model fallback)', async () => {
  const { classifyAiError } = await import('@/lib/aiQueue');
  it('recognises the failures that should move to the next model', () => {
    expect(classifyAiError({ status: 503, message: 'This model is currently experiencing high demand' })).toBe('busy');
    expect(classifyAiError({ status: 429, message: 'Quota exceeded for metric generate_requests_per_model_per_day, quotaId: GenerateRequestsPerDayPerProjectPerModel-FreeTier' })).toBe('daily');
    expect(classifyAiError({ status: 429, message: 'quotaId: GenerateRequestsPerMinutePerProjectPerModel-FreeTier' })).toBe('rate');
    expect(classifyAiError({ status: 404, message: 'model is no longer available' })).toBe('unavailable');
    expect(classifyAiError({ message: '{"error":{"code":503,"status":"UNAVAILABLE"}}' })).toBe('busy');
    expect(classifyAiError(new Error('AI call timed out after 30s'))).toBe('slow');
    expect(classifyAiError(new Error('fetch failed'))).toBe('other');
  });
});
