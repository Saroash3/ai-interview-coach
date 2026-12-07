// ============================================================
// scripts/seed.ts   —   npm run seed
// Creates ONE demo user with a FAKE resume, one finished interview,
// one MCQ test and one testing-log entry. Safe to run again: it first
// deletes the demo user's old data. No AI calls, all data is made up.
//   Login:  demo@interviewcoach.test  /  demo-password-123
// ============================================================

import mongoose from 'mongoose';
import { createHash } from 'node:crypto';
import { hashPassword } from '../lib/password';
import { RESUME_RUBRIC } from '../lib/config';
import { connectDb } from '../lib/db';
import { Feedback } from '../lib/models/Feedback';
import { Interview } from '../lib/models/Interview';
import { McqTest } from '../lib/models/McqTest';
import { Resume } from '../lib/models/Resume';
import { User } from '../lib/models/User';
import { checkAwards, mcqScore, overallScore, passMark, questionScore, summarize, verdict, type AiKeyPoint, type RubricPoint } from '../lib/scoring';

const EMAIL = 'demo@interviewcoach.test';
const PASSWORD = 'demo-password-123';

const FAKE_RESUME = {
  name: 'Sam Demo',
  headline: 'Junior Frontend Developer (fictional sample)',
  skills: ['JavaScript', 'TypeScript', 'React', 'Next.js', 'Tailwind CSS', 'Git'],
  experience: [
    {
      role: 'Frontend Intern',
      company: 'Example Studio (fictional)',
      period: 'Jun 2025 – Sep 2025',
      highlights: ['Built a product filter page in React that cut page load time by 30%', 'Wrote unit tests with Vitest for form validation'],
    },
  ],
  projects: [
    { name: 'Study Buddy', description: 'A flashcard web app with spaced repetition; I built the UI and the review algorithm.', tech: ['React', 'TypeScript', 'IndexedDB'] },
  ],
  education: [{ degree: 'BS Computer Science', institution: 'Sample University', year: '2026' }],
};

// Hand-written questions, rubrics and AI-style grading for the demo interview.
const QUESTIONS: { id: string; type: 'domain' | 'resume'; text: string; rubric: RubricPoint[]; answer: string; ai: AiKeyPoint[]; errors: { text: string; why: string }[]; feedback: string; modelAnswer: string }[] = [
  {
    id: 'q1',
    type: 'domain',
    text: 'What is the difference between useEffect and useLayoutEffect in React?',
    rubric: [
      { id: 'k1', point: 'useEffect runs after the browser paints', weight: 40 },
      { id: 'k2', point: 'useLayoutEffect runs before paint, after DOM changes', weight: 40 },
      { id: 'k3', point: 'Gives a use case such as measuring layout', weight: 20 },
    ],
    answer: 'useEffect runs after the screen is painted so it does not block. useLayoutEffect runs earlier, before paint.',
    ai: [
      { id: 'k1', result: 'covered', pointsAwarded: 40, evidence: 'useEffect runs after the screen is painted' },
      { id: 'k2', result: 'partial', pointsAwarded: 20, evidence: 'useLayoutEffect runs earlier, before paint' },
      { id: 'k3', result: 'missing', pointsAwarded: 0, evidence: '' },
    ],
    errors: [],
    feedback: 'Good, clear timing for useEffect. Say that useLayoutEffect runs right after DOM updates, and give an example like measuring an element.',
    modelAnswer: 'useEffect runs after paint, so it is best for data fetching and subscriptions. useLayoutEffect runs after DOM changes but before paint, so use it to measure layout and avoid flicker.',
  },
  {
    id: 'q2',
    type: 'resume',
    text: 'Tell me how you made the product filter page load 30% faster during your internship.',
    rubric: RESUME_RUBRIC.map((r) => ({ ...r })),
    answer: 'I was asked to fix a slow filter page. I memoised the filtered list and loaded images lazily, and measured with Lighthouse. Load time dropped about 30%.',
    ai: [
      { id: 'r1', result: 'covered', pointsAwarded: 25, evidence: 'I was asked to fix a slow filter page' },
      { id: 'r2', result: 'covered', pointsAwarded: 25, evidence: 'I memoised the filtered list and loaded images lazily' },
      { id: 'r3', result: 'partial', pointsAwarded: 12, evidence: 'measured with Lighthouse' },
      { id: 'r4', result: 'covered', pointsAwarded: 25, evidence: 'Load time dropped about 30%' },
    ],
    errors: [],
    feedback: 'Clear story with a measurable result. Explain why memoising helped and what trade-off you considered.',
    modelAnswer: 'On my internship at Example Studio the product filter page was slow. I memoised the filtered list and lazy-loaded images, checked the gain with Lighthouse, and load time fell by about 30%.',
  },
  {
    id: 'q3',
    type: 'domain',
    text: 'Why should list items in React have a key prop?',
    rubric: [
      { id: 'k1', point: 'Keys help React identify which items changed', weight: 50 },
      { id: 'k2', point: 'Keys should be stable and unique, not the array index', weight: 30 },
      { id: 'k3', point: 'Wrong keys can cause bugs with state or re-renders', weight: 20 },
    ],
    answer: 'Keys make the list render faster because React skips items. You should always use the index as key.',
    ai: [
      { id: 'k1', result: 'partial', pointsAwarded: 25, evidence: 'React skips items' },
      { id: 'k2', result: 'missing', pointsAwarded: 0, evidence: '' },
      { id: 'k3', result: 'missing', pointsAwarded: 0, evidence: '' },
    ],
    errors: [{ text: 'You should always use the index as key', why: 'Index keys break when items are reordered or removed; use a stable id.' }],
    feedback: 'You know keys matter for updates, but recommending the index is a common mistake. Use a stable id.',
    modelAnswer: 'Keys let React match old and new list items so it updates only what changed. Use a stable unique id, not the index, or item state can end up on the wrong row.',
  },
];

async function main() {
  await connectDb();

  // Remove old demo data.
  const old = await User.findOne({ email: EMAIL });
  if (old) {
    await Promise.all([Resume.deleteMany({ userId: old._id }), Interview.deleteMany({ userId: old._id }), McqTest.deleteMany({ userId: old._id }), Feedback.deleteMany({ userId: old._id })]);
    await User.deleteOne({ _id: old._id });
  }

  const user = await User.create({ email: EMAIL, name: 'Sam Demo', passwordHash: await hashPassword(PASSWORD) });
  const resume = await Resume.create({
    userId: user._id,
    rawTextHash: createHash('sha256').update(JSON.stringify(FAKE_RESUME)).digest('hex'),
    parsed: FAKE_RESUME,
  });

  const day = 24 * 60 * 60 * 1000;
  const completedAt = new Date(Date.now() - 2 * day);
  const questions = QUESTIONS.map((q) => {
    const checked = checkAwards(q.rubric, q.ai);
    return {
      id: q.id, type: q.type, text: q.text, rubric: q.rubric, answer: q.answer,
      answeredAt: completedAt, gradingStatus: 'done',
      grading: { keyPoints: checked, factualErrors: q.errors, feedback: q.feedback, modelAnswer: q.modelAnswer },
      score: questionScore(checked, q.errors.length),
    };
  });
  const overall = overallScore(questions.map((q) => q.score));
  const mark = passMark('junior', 'medium');
  await Interview.create({
    userId: user._id, resumeId: resume._id,
    jobTitle: 'Junior React Developer', jobDescription: '', domain: 'Frontend', seniority: 'junior', difficulty: 'medium',
    questionCount: 3, includeResumeQuestions: true,
    company: { name: '', facts: [], status: 'none' },
    scheduledFor: completedAt, status: 'completed', completedAt, questions,
    overallScore: overall, passMark: mark, verdict: verdict(overall, mark),
    summary: summarize(questions.flatMap((q) => q.grading.keyPoints)),
  });

  // An upcoming interview (questions are placeholders; no AI call in the seed).
  await Interview.create({
    userId: user._id, jobTitle: 'Frontend Engineer', domain: 'Frontend', seniority: 'mid', difficulty: 'medium',
    questionCount: 3, includeResumeQuestions: false,
    scheduledFor: new Date(Date.now() + 2 * day), status: 'scheduled',
    questions: [
      { id: 'q1', type: 'domain', text: 'What problem does React Context solve?', rubric: [{ id: 'k1', point: 'Avoids prop drilling', weight: 60 }, { id: 'k2', point: 'Mentions re-render cost for consumers', weight: 40 }] },
      { id: 'q2', type: 'domain', text: 'What is the difference between == and === in JavaScript?', rubric: [{ id: 'k1', point: '=== compares without type conversion', weight: 60 }, { id: 'k2', point: '== converts types first, with an example', weight: 40 }] },
      { id: 'q3', type: 'domain', text: 'How would you make a slow page load faster?', rubric: [{ id: 'k1', point: 'Measure first (Lighthouse / DevTools)', weight: 40 }, { id: 'k2', point: 'Names a concrete fix such as code splitting or image optimisation', weight: 60 }] },
    ],
  });

  const mcqQuestions = [
    { text: 'What does `typeof null` return?', options: ['"null"', '"object"', '"undefined"', '"number"'], correctIndex: 1, explanation: 'A long-standing JavaScript quirk: typeof null is "object".', topic: 'JavaScript types', chosenIndex: 1 },
    { text: 'Which hook runs code after every render by default?', options: ['useMemo', 'useRef', 'useEffect', 'useId'], correctIndex: 2, explanation: 'useEffect without a dependency array runs after every render.', topic: 'React hooks', chosenIndex: 2 },
    { text: 'Which CSS unit is relative to the root font size?', options: ['em', 'rem', 'vh', '%'], correctIndex: 1, explanation: 'rem = root em.', topic: 'CSS', chosenIndex: 0 },
    { text: 'What does `[1,2,3].map(x => x * 2)` return?', options: ['[2,4,6]', '[1,2,3]', '12', 'undefined'], correctIndex: 0, explanation: 'map returns a new array with each value doubled.', topic: 'JavaScript types', chosenIndex: 0 },
    { text: 'Which HTTP status means "Not Found"?', options: ['200', '301', '404', '500'], correctIndex: 2, explanation: '404 is Not Found.', topic: 'HTTP', chosenIndex: null },
  ];
  const mcq = mcqScore(mcqQuestions);
  await McqTest.create({
    userId: user._id, domain: 'Frontend', seniority: 'junior', difficulty: 'easy', questionCount: 5, timed: false,
    questions: mcqQuestions, score: mcq.score, topicScores: mcq.topicScores, status: 'submitted', submittedAt: new Date(Date.now() - day),
  });

  await Feedback.create({
    userId: user._id, interviewerName: 'Tester A (sample)',
    whatTheyTried: 'Ran a 30-second Frontend interview on a phone.',
    whatWentWrong: 'Did not notice the timer until 3 seconds were left.',
    whatWeFixed: 'Timer turns red with a progress bar in the last 3 seconds.',
  });

  console.log(`Seeded demo user ${EMAIL} (password: ${PASSWORD}). Interview score ${overall}, MCQ score ${mcq.score}.`);
  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Seed failed:', (err as Error).message);
  await mongoose.disconnect();
  process.exit(1);
});
