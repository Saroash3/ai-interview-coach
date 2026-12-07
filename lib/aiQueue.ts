// ============================================================
// lib/aiQueue.ts
// ONE shared queue for every Gemini call in the app, with AUTOMATIC MODEL FALLBACK.
//
// Why: the free tier allows only a few requests per minute and per day, and
// popular models are often "busy". So for every call the queue:
//   1. runs calls one at a time, in order (first in, first out);
//   2. tries the tier's models in order (see AI_MODELS in config.ts);
//   3. if a model is busy (503), out of quota (429) or unavailable (404),
//      it puts that model on a short "cooldown" and tries the NEXT model;
//   4. a model whose DAILY quota is used up is skipped until tomorrow;
//   5. if every model fails, it waits (2s, 4s, 8s) and goes through the list again;
//   6. only when nothing works does the user see a friendly error.
// ============================================================

import { AI_BACKOFF_START_MS, AI_CALL_TIMEOUT_MS, AI_TOTAL_BUDGET_MS, AI_LIMITS_PER_MODEL, AI_MAX_RETRIES, AI_MODEL_COOLDOWN_MS, AI_MODELS } from './config';

export type AiTier = 'main' | 'fast';

// Every model's daily quota is used up. The API turns this into a friendly message.
export class DailyLimitError extends Error {
  constructor() {
    super("Today's free AI limit is used up. Please try again tomorrow (it resets at midnight Pacific time).");
    this.name = 'DailyLimitError';
  }
}

// Every model stayed busy after all retries. The API turns this into a friendly message.
export class AiBusyError extends Error {
  constructor() {
    super('The AI service is very busy right now. Please try again in a minute.');
    this.name = 'AiBusyError';
  }
}

type ModelState = {
  lastCallAt: number;
  usedToday: number;
  exhaustedDay: string; // the Pacific day on which Google said "daily quota used up"
  coolUntil: number; // skip this model until this time (ms)
};

type QueueState = {
  tail: Promise<unknown>; // the end of the line: each new job waits for this
  waiting: number; // how many jobs are in line
  day: string;
  models: Record<string, ModelState>;
};

// Kept on globalThis so it survives Next.js hot reloads in development.
const g = globalThis as unknown as { aiQueueV2?: QueueState };
const state: QueueState = g.aiQueueV2 ?? { tail: Promise.resolve(), waiting: 0, day: '', models: {} };
g.aiQueueV2 = state;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Google resets daily limits at midnight Pacific time, so we count days the same way.
function pacificDay(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
}

function modelState(model: string): ModelState {
  return (state.models[model] ??= { lastCallAt: 0, usedToday: 0, exhaustedDay: '', coolUntil: 0 });
}

// ---------- Reading Google's errors ----------

export type Failure = 'daily' | 'rate' | 'busy' | 'slow' | 'unavailable' | 'other';

export function classifyAiError(err: unknown): Failure {
  const e = err as { status?: number; message?: string };
  const msg = e?.message ?? '';
  const status = e?.status ?? Number(msg.match(/"code":\s*(\d{3})/)?.[1] ?? 0);
  if (status === 429 || /RESOURCE_EXHAUSTED/.test(msg)) {
    return /PerDay|per day|daily/i.test(msg) ? 'daily' : 'rate';
  }
  if (status === 503 || status === 500 || status === 504 || /DEADLINE_EXCEEDED/.test(msg)) return 'busy';
  if (/UNAVAILABLE|high demand|overloaded/i.test(msg)) return 'busy';
  if (/timed out/i.test(msg)) return 'slow';
  if (status === 404 || status === 400 || status === 403) return 'unavailable';
  return 'other';
}

// Google sometimes says how long to wait, e.g. "retryDelay": "23s".
function suggestedDelayMs(err: unknown): number {
  const msg = (err as { message?: string })?.message ?? '';
  const m = msg.match(/retryDelay"?\s*[:=]\s*"?(\d+(?:\.\d+)?)s/);
  return m ? Math.ceil(parseFloat(m[1]) * 1000) : 0;
}

// A promise that fails if `p` takes longer than `ms`.
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`AI call timed out after ${Math.round(ms / 1000)}s`)), ms);
  });
  return Promise.race([p, timeout]).finally(() => clearTimeout(timer));
}

// ---------- The queue ----------

// How many jobs are waiting (used to show "scoring..." status).
export function queueLength(): number {
  return state.waiting;
}

// Put one AI call in the queue. `call(model)` is only started when it is this job's
// turn, and may be called again with a different model if the first one fails.
// Returns the result and the name of the model that answered.
export function runAi<T>(tier: AiTier, call: (model: string) => Promise<T>): Promise<{ result: T; model: string }> {
  state.waiting += 1;
  const job = state.tail.then(() => runWithFallback(tier, call));
  // The next job waits for this one, whether it succeeds or fails.
  state.tail = job.catch(() => undefined).finally(() => {
    state.waiting -= 1;
  });
  return job;
}

async function runWithFallback<T>(tier: AiTier, call: (model: string) => Promise<T>): Promise<{ result: T; model: string }> {
  const models = AI_MODELS[tier];
  if (models.length === 0) throw new Error(`No AI models configured for "${tier}". Set AI_MODEL_${tier.toUpperCase()} in .env.local.`);
  let lastError: unknown = null;
  const startedAt = Date.now();
  const outOfTime = () => Date.now() - startedAt > AI_TOTAL_BUDGET_MS;

  for (let round = 0; round <= AI_MAX_RETRIES; round++) {
    const today = pacificDay();
    if (state.day !== today) {
      state.day = today;
      for (const m of Object.values(state.models)) m.usedToday = 0;
    }

    // Models that can still be used today.
    const usable = models.filter((name) => {
      const m = modelState(name);
      return m.exhaustedDay !== today && m.usedToday < AI_LIMITS_PER_MODEL.requestsPerDay;
    });
    if (usable.length === 0) throw new DailyLimitError();
    // Prefer models that are not cooling down; on the last round, try them anyway.
    const ready = usable.filter((name) => modelState(name).coolUntil <= Date.now());
    const candidates = ready.length > 0 ? ready : round === AI_MAX_RETRIES ? usable : [];

    for (const name of candidates) {
      if (outOfTime()) break;
      const m = modelState(name);
      // Space out calls to the same model: at most `requestsPerMinute` per minute.
      const wait = m.lastCallAt + Math.ceil(60000 / AI_LIMITS_PER_MODEL.requestsPerMinute) - Date.now();
      if (wait > 0) await sleep(wait);
      m.lastCallAt = Date.now();
      m.usedToday += 1;
      try {
        const result = await withTimeout(call(name), AI_CALL_TIMEOUT_MS);
        if (name !== models[0]) console.info(`[ai] ${tier}: answered by fallback model ${name}`);
        return { result, model: name };
      } catch (err) {
        lastError = err;
        const kind = classifyAiError(err);
        if (kind === 'daily') m.exhaustedDay = today;
        if (kind === 'rate') m.coolUntil = Date.now() + Math.max(AI_MODEL_COOLDOWN_MS.perMinuteLimit, suggestedDelayMs(err));
        if (kind === 'busy' || kind === 'other') m.coolUntil = Date.now() + AI_MODEL_COOLDOWN_MS.busy;
        if (kind === 'slow') m.coolUntil = Date.now() + AI_MODEL_COOLDOWN_MS.slow;
        if (kind === 'unavailable') m.coolUntil = Date.now() + AI_MODEL_COOLDOWN_MS.unavailable;
        // Log only the model and the kind of failure (never prompts, resumes or answers).
        console.warn(`[ai] ${tier}: ${name} failed (${kind}), trying the next model`);
      }
    }

    if (outOfTime()) break;
    if (round < AI_MAX_RETRIES) await sleep(AI_BACKOFF_START_MS * 2 ** round);
  }

  // Nothing worked.
  if (models.every((name) => modelState(name).exhaustedDay === pacificDay())) throw new DailyLimitError();
  if (lastError && classifyAiError(lastError) === 'other') throw lastError;
  throw new AiBusyError();
}
