// ============================================================
// lib/grading.ts
// Grading answers in the background.
// 1. The answer route SAVES the answer first (so it is never lost),
//    marks it "queued", and then calls gradeQuestion() after replying.
// 2. gradeQuestion() asks the AI to score it (via the shared AI queue),
//    then OUR code checks and computes the score (lib/scoring.ts).
// 3. When every question is graded and the interview is finished,
//    finalizeIfReady() computes the overall score, verdict and summary.
// ============================================================

import { after } from 'next/server';
import { scoreAnswer } from './ai';
import { SCORING_STUCK_AFTER_MS } from './config';
import { connectDb } from './db';
import { Interview } from './models/Interview';
import { Resume } from './models/Resume';
import type { ParsedResume } from './schemas';
import {
  checkAwards,
  isEmptyAnswer,
  overallScore,
  passMark,
  questionScore,
  summarize,
  verdict,
  type CheckedKeyPoint,
  type RubricPoint,
} from './scoring';

type StoredQuestion = {
  id: string;
  type: 'domain' | 'resume';
  text: string;
  rubric: RubricPoint[];
  answer?: string;
  gradingStatus: 'not_answered' | 'queued' | 'done' | 'failed';
  gradingQueuedAt?: Date;
  grading?: { keyPoints?: CheckedKeyPoint[] };
  score?: number;
};

// Grading result for an empty / "I don't know" answer: 0 points, no AI call.
export function zeroGrading(rubric: RubricPoint[]) {
  return {
    keyPoints: rubric.map((r) => ({ ...r, result: 'missing', pointsAwarded: 0, evidence: '' })),
    factualErrors: [],
    feedback: 'No answer was given, so this question scores 0.',
    modelAnswer: '',
  };
}

// Run grading after the HTTP response has been sent (best effort).
// If the server restarts mid-way, the question stays "queued"; after a few
// minutes markStuckAsFailed() turns it into "failed" so the user can retry.
export function gradeInBackground(interviewId: string, questionId: string): void {
  after(() => gradeQuestion(interviewId, questionId));
}

export async function gradeQuestion(interviewId: string, questionId: string): Promise<void> {
  await connectDb();
  const interview = await Interview.findById(interviewId).lean<{ resumeId?: unknown; questions: StoredQuestion[] }>();
  const q = interview?.questions.find((x) => x.id === questionId);
  if (!interview || !q) return;

  const set = (fields: Record<string, unknown>) => {
    const update: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields)) update[`questions.$.${k}`] = v;
    return Interview.updateOne({ _id: interviewId, 'questions.id': questionId }, { $set: update });
  };

  // Empty or "I don't know" -> 0, no AI call.
  if (isEmptyAnswer(q.answer)) {
    await set({ grading: zeroGrading(q.rubric), score: 0, gradingStatus: 'done', gradingError: '' });
    await finalizeIfReady(interviewId);
    return;
  }

  let resume: ParsedResume | null = null;
  if (q.type === 'resume' && interview.resumeId) {
    const doc = await Resume.findById(interview.resumeId).lean<{ parsed: ParsedResume }>();
    resume = doc?.parsed ?? null;
  }

  // Try once, retry once, then give up and let the user press "Retry scoring".
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const ai = await scoreAnswer({ type: q.type, question: q.text, rubric: q.rubric, answer: q.answer ?? '', resume });
      const checked = checkAwards(q.rubric, ai.keyPoints);
      // Resume questions cannot have factual errors (we cannot check the person's claims).
      const errors = q.type === 'resume' ? [] : ai.factualErrors;
      const score = questionScore(checked, errors.length);

      if (process.env.NODE_ENV !== 'production') {
        const ourSum = checked.reduce((s, p) => s + p.pointsAwarded, 0);
        if (Math.round(ai.questionScore) !== ourSum) {
          console.warn(`[grading] AI said questionScore=${ai.questionScore}, our checked sum=${ourSum}. Using ours.`);
        }
      }

      await set({
        grading: { keyPoints: checked, factualErrors: errors, feedback: ai.feedback, modelAnswer: ai.modelAnswer, aiQuestionScore: ai.questionScore, model: ai.model },
        score,
        gradingStatus: 'done',
        gradingError: '',
      });
      await finalizeIfReady(interviewId);
      return;
    } catch (err) {
      const name = (err as Error)?.name;
      // Daily quota: retrying now will not help.
      if (name === 'DailyLimitError' || attempt === 2) {
        await set({ gradingStatus: 'failed', gradingError: (err as Error)?.message?.slice(0, 200) ?? 'Scoring failed.' });
        return;
      }
    }
  }
}

// Called when the interview is finished and after every grading job.
// Computes the final result once every question has a score.
export async function finalizeIfReady(interviewId: string): Promise<void> {
  await connectDb();
  const iv = await Interview.findById(interviewId).lean<{
    status: string;
    seniority: 'junior' | 'mid' | 'senior';
    difficulty: 'easy' | 'medium' | 'hard';
    questions: StoredQuestion[];
  }>();
  if (!iv || iv.status !== 'completed') return;
  if (!iv.questions.every((q) => q.gradingStatus === 'done')) return;

  const overall = overallScore(iv.questions.map((q) => q.score ?? 0));
  const mark = passMark(iv.seniority, iv.difficulty);
  const allPoints = iv.questions.flatMap((q) => q.grading?.keyPoints ?? []);
  await Interview.updateOne(
    { _id: interviewId },
    { $set: { overallScore: overall, passMark: mark, verdict: verdict(overall, mark), summary: summarize(allPoints) } },
  );
}

// A "queued" question older than a few minutes was probably lost
// (for example the dev server restarted). Mark it failed so it can be retried.
export async function markStuckAsFailed(interviewId: string, questions: StoredQuestion[]): Promise<boolean> {
  const cutoff = Date.now() - SCORING_STUCK_AFTER_MS;
  const stuck = questions.filter(
    (q) => q.gradingStatus === 'queued' && q.gradingQueuedAt && new Date(q.gradingQueuedAt).getTime() < cutoff,
  );
  for (const q of stuck) {
    await Interview.updateOne(
      { _id: interviewId, 'questions.id': q.id },
      { $set: { 'questions.$.gradingStatus': 'failed', 'questions.$.gradingError': 'Scoring was interrupted. Please retry.' } },
    );
  }
  return stuck.length > 0;
}
