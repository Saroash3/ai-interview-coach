// ============================================================
// lib/http.ts
// Small helpers so every API route answers errors the same way.
// Wrap a route in `handle(...)`: any thrown error becomes a friendly JSON reply.
// ============================================================

import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { AiBusyError, DailyLimitError } from './aiQueue';

// Throw this anywhere in a route to send a specific status and message.
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export function ok(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function fail(status: number, error: string, fields?: Record<string, string>) {
  return NextResponse.json({ error, fields }, { status });
}

// Read the JSON body; a broken body becomes a 400 error.
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new HttpError(400, 'The request body must be JSON.');
  }
}

// Turn Zod's error list into { fieldName: "message" } for the form.
function fieldErrors(err: ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join('.') || 'form';
    out[key] ??= issue.message;
  }
  return out;
}

export async function handle(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpError) return fail(err.status, err.message);
    if (err instanceof ZodError) return fail(400, 'Please check the highlighted fields.', fieldErrors(err));
    if (err instanceof DailyLimitError) return fail(429, err.message);
    if (err instanceof AiBusyError) return fail(503, err.message);
    if ((err as { status?: number })?.status === 429) return fail(429, 'The AI is getting too many requests. Please wait a minute and try again.');
    if ((err as Error)?.name === 'AiOutputError') return fail(502, (err as Error).message);
    if ((err as Error)?.name === 'CastError') return fail(404, 'Not found.');
    // Unknown error: log only the message (never request bodies, resumes or answers).
    // Short, and only the error message: AI errors never contain the user's text, but we cut them anyway.
    console.error('[api] unexpected error:', (err as Error)?.message?.slice(0, 300));
    return fail(500, 'Something went wrong on our side. Please try again.');
  }
}
