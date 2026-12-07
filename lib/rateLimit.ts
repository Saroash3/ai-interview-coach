// ============================================================
// lib/rateLimit.ts
// Simple per-user limit on the routes that call the AI, so one person
// cannot use up the whole team's free quota. Kept in memory: it resets
// when the server restarts, which is fine for a prototype.
// ============================================================

import { USER_AI_REQUESTS_PER_10_MIN } from './config';
import { HttpError } from './http';

const WINDOW_MS = 10 * 60 * 1000;
const g = globalThis as unknown as { aiUserHits?: Map<string, number[]> };
const hits: Map<string, number[]> = g.aiUserHits ?? new Map();
g.aiUserHits = hits;

// Call this at the start of an AI route. `cost` = how many AI calls the action makes.
export function checkAiRateLimit(userId: string, cost = 1): void {
  const now = Date.now();
  const recent = (hits.get(userId) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length + cost > USER_AI_REQUESTS_PER_10_MIN) {
    throw new HttpError(429, 'You are going a bit fast. Please wait a few minutes and try again.');
  }
  for (let i = 0; i < cost; i++) recent.push(now);
  hits.set(userId, recent);
}
