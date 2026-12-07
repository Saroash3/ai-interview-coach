// ============================================================
// lib/views.ts
// Turns database documents into the safe JSON we send to the browser.
// The important rules live here:
// - During an interview the rubric (the expected answer points) is hidden.
// - In an MCQ test, correctIndex and explanation are hidden until submitted.
// ============================================================

/* eslint-disable @typescript-eslint/no-explicit-any */

import type { CheckedKeyPoint, RubricPoint } from './scoring';

export type QuestionView = {
  id: string;
  type: 'domain' | 'resume';
  text: string;
  answered: boolean;
  answer?: string;
  rubric?: RubricPoint[];
  gradingStatus?: 'not_answered' | 'queued' | 'done' | 'failed';
  gradingError?: string;
  grading?: { keyPoints: CheckedKeyPoint[]; factualErrors: { text: string; why: string }[]; feedback: string; modelAnswer: string; model?: string };
  score?: number;
};

export type InterviewView = {
  id: string;
  jobTitle: string;
  domain: string;
  seniority: 'junior' | 'mid' | 'senior';
  difficulty: 'easy' | 'medium' | 'hard';
  questionCount: number;
  includeResumeQuestions: boolean;
  company: { name: string; status: 'none' | 'found' | 'not_found' | 'unavailable'; facts: { text: string; sourceUrl: string; sourceTitle: string }[] };
  scheduledFor: string;
  status: 'scheduled' | 'in_progress' | 'completed';
  createdAt: string;
  completedAt: string | null;
  overallScore: number | null;
  passMark: number | null;
  verdict: 'meets' | 'not_yet' | null;
  summary: { strengths: string[]; practise: string[] };
  questions: QuestionView[];
};

export type McqQuestionView = { text: string; options: string[]; topic: string; correctIndex?: number; explanation?: string; chosenIndex?: number | null };
export type McqView = {
  id: string;
  domain: string;
  seniority: string;
  difficulty: string;
  questionCount: number;
  timed: boolean;
  status: 'in_progress' | 'submitted';
  createdAt: string;
  submittedAt: string | null;
  score: number | null;
  topicScores: { topic: string; correct: number; total: number; percent: number }[];
  questions: McqQuestionView[];
};

export function interviewView(iv: any): InterviewView {
  const finished = iv.status === 'completed';
  return {
    id: String(iv._id),
    jobTitle: iv.jobTitle,
    domain: iv.domain,
    seniority: iv.seniority,
    difficulty: iv.difficulty,
    questionCount: iv.questionCount,
    includeResumeQuestions: iv.includeResumeQuestions,
    company: { name: iv.company?.name ?? '', status: iv.company?.status ?? 'none', facts: iv.company?.facts ?? [] },
    scheduledFor: iv.scheduledFor,
    status: iv.status,
    createdAt: iv.createdAt,
    completedAt: iv.completedAt ?? null,
    overallScore: iv.overallScore ?? null,
    passMark: iv.passMark ?? null,
    verdict: iv.verdict ?? null,
    summary: iv.summary ?? { strengths: [], practise: [] },
    questions: (iv.questions ?? []).map((q: any) => ({
      id: q.id,
      type: q.type,
      text: q.text,
      answered: q.gradingStatus !== 'not_answered',
      // Everything below is only shown once the interview is over.
      answer: finished ? (q.answer ?? '') : undefined,
      rubric: finished ? q.rubric : undefined,
      gradingStatus: finished ? q.gradingStatus : undefined,
      gradingError: finished ? (q.gradingError ?? '') : undefined,
      grading: finished && q.gradingStatus === 'done' ? q.grading : undefined,
      score: finished && q.gradingStatus === 'done' ? q.score : undefined,
    })),
  };
}

// Short version for lists (dashboard).
export function interviewListItem(iv: any) {
  return {
    id: String(iv._id),
    jobTitle: iv.jobTitle,
    domain: iv.domain,
    seniority: iv.seniority,
    difficulty: iv.difficulty,
    questionCount: iv.questionCount,
    scheduledFor: iv.scheduledFor,
    status: iv.status,
    createdAt: iv.createdAt,
    completedAt: iv.completedAt ?? null,
    overallScore: iv.overallScore ?? null,
    verdict: iv.verdict ?? null,
  };
}

export function mcqView(t: any): McqView {
  const submitted = t.status === 'submitted';
  return {
    id: String(t._id),
    domain: t.domain,
    seniority: t.seniority,
    difficulty: t.difficulty,
    questionCount: t.questionCount,
    timed: t.timed,
    status: t.status,
    createdAt: t.createdAt,
    submittedAt: t.submittedAt ?? null,
    score: submitted ? t.score : null,
    topicScores: submitted ? t.topicScores : [],
    questions: (t.questions ?? []).map((q: any) => ({
      text: q.text,
      options: q.options,
      topic: q.topic,
      // Secret until the test is submitted:
      correctIndex: submitted ? q.correctIndex : undefined,
      explanation: submitted ? q.explanation : undefined,
      chosenIndex: submitted ? q.chosenIndex : undefined,
    })),
  };
}
