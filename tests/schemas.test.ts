// Unit tests for the Zod schemas: what we accept from users and from the AI.
import { describe, expect, it } from 'vitest';
import { aiMcqQuestionSchema, aiScoringSchema, answerSchema, interviewCreateSchema, mcqQuestionProblems, mcqSubmitSchema, signupSchema } from '@/lib/schemas';

describe('signupSchema', () => {
  it('accepts a valid signup and lowercases the email', () => {
    const r = signupSchema.parse({ name: 'Sam', email: 'Sam@Example.COM ', password: 'longenough' });
    expect(r.email).toBe('sam@example.com');
  });
  it('rejects short passwords and bad emails', () => {
    expect(signupSchema.safeParse({ name: 'Sam', email: 'nope', password: 'longenough' }).success).toBe(false);
    expect(signupSchema.safeParse({ name: 'Sam', email: 'a@b.co', password: 'short' }).success).toBe(false);
  });
});

describe('interviewCreateSchema', () => {
  const base = { jobTitle: 'React Developer', domain: 'Frontend', seniority: 'junior', difficulty: 'medium', questionCount: 5 };
  it('accepts a minimal valid interview with defaults', () => {
    const r = interviewCreateSchema.parse(base);
    expect(r.includeResumeQuestions).toBe(true);
    expect(r.companyName).toBe('');
  });
  it('only allows the offered question counts', () => {
    expect(interviewCreateSchema.safeParse({ ...base, questionCount: 4 }).success).toBe(false);
    expect(interviewCreateSchema.safeParse({ ...base, questionCount: 15 }).success).toBe(true);
  });
  it('rejects unknown domains', () => {
    expect(interviewCreateSchema.safeParse({ ...base, domain: 'Cooking' }).success).toBe(false);
  });
});

describe('answer and MCQ submit', () => {
  it('limits answer length', () => {
    expect(answerSchema.safeParse({ questionId: 'q1', answer: 'x'.repeat(4001) }).success).toBe(false);
    expect(answerSchema.safeParse({ questionId: 'q1', answer: '' }).success).toBe(false);
    expect(answerSchema.safeParse({ questionId: 'q1', answer: '   ' }).success).toBe(false);
    expect(answerSchema.safeParse({ questionId: 'q1', answer: 'Use a Map.' }).success).toBe(true);
  });
  it('allows skipped MCQ answers but not out-of-range ones', () => {
    expect(mcqSubmitSchema.safeParse({ answers: [0, null, 3] }).success).toBe(true);
    expect(mcqSubmitSchema.safeParse({ answers: [4] }).success).toBe(false);
  });
});

describe('aiScoringSchema (AI output)', () => {
  const good = {
    keyPoints: [{ id: 'k1', result: 'covered', pointsAwarded: 40, evidence: 'quote' }],
    factualErrors: [],
    questionScore: 40,
    feedback: 'Good.',
    modelAnswer: 'An answer.',
  };
  it('accepts the brief’s exact shape', () => {
    expect(aiScoringSchema.safeParse(good).success).toBe(true);
  });
  it('rejects unknown results and missing fields', () => {
    expect(aiScoringSchema.safeParse({ ...good, keyPoints: [{ ...good.keyPoints[0], result: 'great' }] }).success).toBe(false);
    const noFeedback: Partial<typeof good> = { ...good };
    delete noFeedback.feedback;
    expect(aiScoringSchema.safeParse(noFeedback).success).toBe(false);
  });
});

describe('MCQ question checks (AI output)', () => {
  const q = { question: 'What does typeof null return?', options: ['"null"', '"object"', '"undefined"', '"number"'], correctIndex: 1, explanation: 'A JS quirk.', topic: 'Types' };
  it('accepts a well-formed question', () => {
    expect(aiMcqQuestionSchema.safeParse(q).success).toBe(true);
    expect(mcqQuestionProblems(q)).toEqual([]);
  });
  it('rejects 3 options or a bad index', () => {
    expect(aiMcqQuestionSchema.safeParse({ ...q, options: q.options.slice(0, 3) }).success).toBe(false);
    expect(aiMcqQuestionSchema.safeParse({ ...q, correctIndex: 4 }).success).toBe(false);
  });
  it('flags repeated options', () => {
    expect(mcqQuestionProblems({ ...q, options: ['A', 'b', 'B ', 'c'] })).toContain('repeated options');
  });
});
