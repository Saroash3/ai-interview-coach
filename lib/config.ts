// ============================================================
// lib/config.ts
// Every number the team might want to change lives here, in one place.
// No other file should hard-code these values.
// ============================================================

// ---------- Interview length ----------

// Interviews are untimed: the user answers each question in their own time
// (typing or speaking) and moves on only after giving an answer.
// The setup page offers these question counts.
export const INTERVIEW_QUESTION_COUNTS = [3, 5, 8, 10, 15] as const;
export const DEFAULT_INTERVIEW_QUESTIONS = 5;

// How many rubric key points each question gets. With no timer the user can
// give a full answer, so each question checks 3 to 4 key ideas.
export function rubricPointRange(): { min: number; max: number } {
  return { min: 3, max: 4 };
}

// ---------- Choices ----------

// Grouped for the <select> (shown as optgroups). Add a domain by adding it to a group.
export const DOMAIN_GROUPS = [
  { group: 'Software engineering', domains: ['Frontend', 'Backend', 'Full-stack', 'Mobile', 'Game development', 'Embedded / IoT', 'Systems programming'] },
  { group: 'AI and data', domains: ['Artificial Intelligence', 'Machine Learning', 'Generative AI / LLMs', 'Data Science', 'Data Engineering', 'Data Analytics / BI', 'Computer Vision', 'NLP'] },
  { group: 'Cloud and infrastructure', domains: ['DevOps', 'Cloud Engineering', 'Site Reliability (SRE)', 'Networking', 'Database Administration', 'Platform Engineering'] },
  { group: 'Quality and automation', domains: ['QA / Manual Testing', 'Test Automation', 'RPA / Business Automation', 'Workflow Automation (Zapier, n8n)'] },
  { group: 'Security', domains: ['Cybersecurity', 'Penetration Testing', 'Cloud Security'] },
  { group: 'Emerging tech', domains: ['Blockchain / Web3', 'AR / VR', 'Robotics'] },
  { group: 'Product and design', domains: ['UI/UX Design', 'Product Management', 'Business Analysis', 'Technical Writing'] },
  { group: 'IT and enterprise', domains: ['IT Support', 'Salesforce / CRM', 'SAP / ERP'] },
] as const;
export const DOMAINS = DOMAIN_GROUPS.flatMap((g) => g.domains) as unknown as readonly [
  (typeof DOMAIN_GROUPS)[number]['domains'][number],
  ...(typeof DOMAIN_GROUPS)[number]['domains'][number][],
];
export const SENIORITIES = ['junior', 'mid', 'senior'] as const;
export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Domain = (typeof DOMAINS)[number];
export type Seniority = (typeof SENIORITIES)[number];
export type Difficulty = (typeof DIFFICULTIES)[number];

// About 20% of questions come from the resume (when the switch is on).
export const RESUME_QUESTION_SHARE = 0.2;

// ---------- Scoring and pass marks ----------

// Base pass mark by seniority, then adjusted by difficulty.
export const PASS_MARK_BASE: Record<Seniority, number> = { junior: 55, mid: 65, senior: 75 };
export const PASS_MARK_DIFFICULTY_ADJUST: Record<Difficulty, number> = { easy: -5, medium: 0, hard: 5 };

// Each factual error costs this many points, up to a maximum total penalty.
export const FACTUAL_ERROR_PENALTY = 10;
export const MAX_FACTUAL_ERROR_PENALTY = 30;

// Resume questions are scored on explanation quality with these four fixed points (25 each).
export const RESUME_RUBRIC = [
  { id: 'r1', point: 'Says clearly what they personally did', weight: 25 },
  { id: 'r2', point: 'Explains why they made the key choice', weight: 25 },
  { id: 'r3', point: 'Gives a specific detail (a number, a tool, a problem)', weight: 25 },
  { id: 'r4', point: 'Names a result or a lesson learned', weight: 25 },
];

// ---------- MCQ tests ----------

export const MCQ_QUESTION_COUNTS = [5, 10, 15, 20] as const;
export const MCQ_SECONDS_PER_QUESTION = 45; // used only when the optional timer is on

// ---------- AI (Google Gemini) ----------

// Each tier is an ORDERED LIST of models. If the first model is busy (503), out of
// quota (429) or unavailable (404), the queue automatically tries the next one.
// Set them in .env.local as comma-separated lists, best model first, e.g.
//   AI_MODEL_MAIN=gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite
// main: questions and scoring.  fast: cheap tasks such as resume parsing.
const DEFAULT_MAIN_MODELS = ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.6-flash', 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const DEFAULT_FAST_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite', 'gemini-3.6-flash', 'gemini-3.5-flash'];

function modelList(value: string | undefined, fallback: string[]): string[] {
  const list = (value ?? '').split(',').map((m) => m.trim()).filter(Boolean);
  // Your own choices first, then the defaults as extra back-ups (no duplicates).
  return [...new Set([...list, ...fallback])];
}

export const AI_MODELS = {
  main: modelList(process.env.AI_MODEL_MAIN, DEFAULT_MAIN_MODELS),
  fast: modelList(process.env.AI_MODEL_FAST, DEFAULT_FAST_MODELS),
};

export const SCORING_SEED = 42;
export const SCORING_THINKING_LEVEL = 'low' as const;

// Free-tier limits PER MODEL (each model has its own quota at Google). Google does not
// publish them; see https://aistudio.google.com/rate-limit . Deliberately conservative.
export const AI_LIMITS_PER_MODEL = { requestsPerMinute: 10, requestsPerDay: 250 };

// How long to skip a model after it fails, before trying it again.
export const AI_MODEL_COOLDOWN_MS = {
  busy: 30 * 1000, // 503 "high demand"
  slow: 5 * 60 * 1000, // timed out: skip it for a while so the next requests go straight to a model that answers
  perMinuteLimit: 60 * 1000, // 429 per-minute quota
  unavailable: 10 * 60 * 1000, // 404 / 400 / 403: model missing or refuses our request
};

// Company research uses Google Search grounding, which is NOT on the free tier.
// Leave this off unless your key is on a paid tier; the setup page then says "not found".
export const COMPANY_RESEARCH_ENABLED = process.env.ENABLE_COMPANY_RESEARCH === 'true';

// If EVERY model in the list fails, wait and go through the list again, up to this many times.
export const AI_MAX_RETRIES = 3;
export const AI_BACKOFF_START_MS = 2000; // 2s, 4s, 8s
// One call to one model may take at most this long; a model that hangs is treated as busy
// and the next model is tried. Without this, one stuck call would block the whole queue.
export const AI_CALL_TIMEOUT_MS = 30_000;
// Give up on a whole request (all models, all retries) after this long and show "busy, try again".
// Kept under the Vercel route limit (maxDuration = 300 s on AI routes).
export const AI_TOTAL_BUDGET_MS = 150_000;

// Simple per-user limit on our AI routes (protects the shared free quota).
export const USER_AI_REQUESTS_PER_10_MIN = 40;

// A question whose scoring has been "queued" for longer than this is treated as stuck
// (for example after a server restart) and the user is offered a retry button.
export const SCORING_STUCK_AFTER_MS = 3 * 60 * 1000;

// ---------- Plans (simulated payments) ----------

export const FREE_INTERVIEWS_PER_MONTH = 2;
export const PRO_PRICE_RS = 1499; // per month, demo only, no real payment

// ---------- Accounts ----------

export const SESSION_COOKIE = 'aic_session';
// The signed token stops working after this many hours, even if the browser stays open.
export const SESSION_MAX_HOURS = 12;
// The cookie has no expiry date, so closing the browser logs the user out.
// In development, restarting the server (npm run dev) also logs everyone out, so the app
// always starts at the login. In production this is off, because servers restart on their own.
export const LOGOUT_ON_SERVER_RESTART = process.env.NODE_ENV !== 'production';
