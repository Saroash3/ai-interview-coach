// ============================================================
// lib/schemas.ts
// Zod schemas: the "shape rules" for everything that enters the app.
// 1. What users send to our API routes (forms).
// 2. What Gemini sends back (AI JSON). We never trust AI output without checking it here.
// ============================================================

import { z } from 'zod';
import { DIFFICULTIES, DOMAINS, INTERVIEW_QUESTION_COUNTS, MCQ_QUESTION_COUNTS, SENIORITIES } from './config';

// ---------- Accounts ----------

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(60),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(8, 'Use at least 8 characters').max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Enter your password').max(100),
});

// ---------- Resume ----------

// The structured resume Gemini produces (and the user can correct before saving).
export const parsedResumeSchema = z.object({
  name: z.string().max(100),
  headline: z.string().max(200),
  skills: z.array(z.string().max(60)).max(60),
  experience: z
    .array(
      z.object({
        role: z.string().max(120),
        company: z.string().max(120),
        period: z.string().max(60),
        highlights: z.array(z.string().max(300)).max(8),
      }),
    )
    .max(15),
  projects: z
    .array(
      z.object({
        name: z.string().max(120),
        description: z.string().max(500),
        tech: z.array(z.string().max(40)).max(15),
      }),
    )
    .max(15),
  education: z
    .array(
      z.object({
        degree: z.string().max(150),
        institution: z.string().max(150),
        year: z.string().max(20),
      }),
    )
    .max(8),
});
export type ParsedResume = z.infer<typeof parsedResumeSchema>;

// Pasted resume text (PDF uploads are turned into text on the server first).
export const resumeTextSchema = z.object({
  text: z.string().trim().min(50, 'The resume text is too short (at least 50 characters).').max(20000, 'The resume text is too long (max 20,000 characters).'),
});

export const resumeSaveSchema = z.object({
  parsed: parsedResumeSchema,
  rawTextHash: z.string().regex(/^[a-f0-9]{64}$/, 'Missing resume fingerprint'),
});

// ---------- Interviews ----------

export const interviewCreateSchema = z.object({
  resumeId: z.string().regex(/^[a-f0-9]{24}$/).optional(),
  jobTitle: z.string().trim().min(2, 'Enter the job title').max(100),
  jobDescription: z.string().trim().max(6000, 'Job description is too long (max 6,000 characters)').optional().default(''),
  domain: z.enum(DOMAINS, 'Pick a domain from the list'),
  seniority: z.enum(SENIORITIES),
  difficulty: z.enum(DIFFICULTIES),
  questionCount: z
    .number()
    .int()
    .refine((v) => (INTERVIEW_QUESTION_COUNTS as readonly number[]).includes(v), 'Pick how many questions you want'),
  includeResumeQuestions: z.boolean().default(true),
  companyName: z.string().trim().max(80).optional().default(''),
  // ISO date string, or empty for "start now"
  scheduledFor: z.string().datetime({ offset: true }).optional(),
});
export type InterviewCreateInput = z.infer<typeof interviewCreateSchema>;

export const answerSchema = z.object({
  questionId: z.string().min(1).max(20),
  // No timer, so an answer is required before moving on (typed or spoken).
  answer: z.string().trim().min(1, 'Type or speak your answer first.').max(4000, 'Answer is too long (max 4,000 characters)'),
});

export const regradeSchema = z.object({ questionId: z.string().min(1).max(20) });

// ---------- MCQ ----------

export const mcqCreateSchema = z.object({
  domain: z.enum(DOMAINS, 'Pick a domain from the list'),
  seniority: z.enum(SENIORITIES),
  difficulty: z.enum(DIFFICULTIES),
  questionCount: z.number().int().refine((v) => (MCQ_QUESTION_COUNTS as readonly number[]).includes(v), 'Pick 5, 10, 15 or 20 questions'),
  timed: z.boolean().default(false),
});

export const mcqSubmitSchema = z.object({
  // one entry per question: the chosen option index, or null if skipped
  answers: z.array(z.number().int().min(0).max(3).nullable()).max(20),
});

// ---------- Feedback log (user testing) ----------

export const feedbackSchema = z.object({
  interviewerName: z.string().trim().min(1, 'Who was tested?').max(80),
  whatTheyTried: z.string().trim().min(1, 'Required').max(2000),
  whatWentWrong: z.string().trim().max(2000).default(''),
  whatWeFixed: z.string().trim().max(2000).default(''),
});

// ============================================================
// AI OUTPUT SCHEMAS (Gemini replies)
// ============================================================

// Questions + rubrics, created once at scheduling time.
export const aiQuestionsSchema = z.object({
  questions: z
    .array(
      z.object({
        type: z.enum(['domain', 'resume']),
        text: z.string().min(10).max(600),
        rubric: z
          .array(
            z.object({
              point: z.string().min(3).max(200),
              weight: z.number().int().min(1).max(100),
            }),
          )
          .min(1)
          .max(5),
      }),
    )
    .min(1)
    .max(40),
});
export type AiQuestions = z.infer<typeof aiQuestionsSchema>;

// The scoring reply for ONE answer (exact shape from the project brief).
export const aiScoringSchema = z.object({
  keyPoints: z
    .array(
      z.object({
        id: z.string().max(20),
        result: z.enum(['covered', 'partial', 'missing']),
        pointsAwarded: z.number(),
        evidence: z.string().max(500),
      }),
    )
    .max(10),
  factualErrors: z.array(z.object({ text: z.string().max(400), why: z.string().max(400) })).max(10),
  questionScore: z.number(),
  feedback: z.string().max(800),
  modelAnswer: z.string().max(1500),
});
export type AiScoring = z.infer<typeof aiScoringSchema>;

// MCQ questions. Extra rules: options must all be different, exactly one correct index.
export const aiMcqQuestionSchema = z.object({
  question: z.string().min(10).max(800),
  options: z.array(z.string().min(1).max(300)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  explanation: z.string().min(5).max(600),
  topic: z.string().min(2).max(40),
});
export const aiMcqSchema = z.object({ questions: z.array(aiMcqQuestionSchema).min(1).max(20) });
export type AiMcq = z.infer<typeof aiMcqSchema>;

// Returns a list of problems with one generated MCQ question ([] means it is fine).
export function mcqQuestionProblems(q: z.infer<typeof aiMcqQuestionSchema>): string[] {
  const problems: string[] = [];
  const normalized = q.options.map((o) => o.trim().toLowerCase());
  if (new Set(normalized).size !== normalized.length) problems.push('repeated options');
  if (q.correctIndex < 0 || q.correctIndex >= q.options.length) problems.push('correct answer index out of range');
  return problems;
}
