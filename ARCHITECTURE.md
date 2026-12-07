# Architecture — AI Interview Coach

A plain-English tour of how the app fits together.

## The big picture

```
                         ┌──────────────────────────────────────────┐
  Browser                │  Next.js app (one server)                │
 ┌───────────┐  pages    │                                          │
 │ React UI  │◄──────────┤  app/…/page.tsx   (server pages, read DB)│
 │ (pages +  │           │                                          │
 │ components)│  fetch   │  app/api/…/route.ts  (JSON API)          │
 │           ├──────────►│     │ check login (lib/auth.ts)          │
 └───────────┘  cookie   │     │ check input (lib/schemas.ts, Zod)  │
                         │     │ check owner (lib/owned.ts)         │
                         │     ▼                                    │
                         │  lib/ai.ts ──► lib/aiQueue.ts ──────────────────► Google Gemini
                         │     │           (one line, RPM spacing,  │        (JSON mode)
                         │     │            daily count, retries)   │
                         │     ▼                                    │
                         │  lib/scoring.ts  (pure maths, tested)    │
                         │     │                                    │
                         │     ▼                                    │
                         │  lib/models/* ── Mongoose ──────────────────────► MongoDB Atlas
                         └──────────────────────────────────────────┘
```

## Folders

| Folder | What lives there |
|---|---|
| `app/` | Every page (`page.tsx`) and every API route (`app/api/**/route.ts`). |
| `components/` | Reusable UI: nav bar, forms, the live interview, result views, chart. |
| `lib/` | All logic. Pages and routes stay thin and call into here. |
| `lib/models/` | The 5 MongoDB collections: users, resumes, interviews, mcqTests, feedback. |
| `scripts/` | `seed.ts` (demo data), `score-consistency.ts` (how stable is AI scoring?). |
| `tests/` | Vitest unit tests for scoring maths and Zod schemas. |

## Key files in `lib/`

| File | Job |
|---|---|
| `config.ts` | Every tunable number: interview question counts, pass marks, rate limits, plan limits. |
| `schemas.ts` | Zod rules for everything that comes in: user forms **and** AI replies. |
| `ai.ts` | The only file that talks to Gemini: parse resume, research company, write questions, score an answer, write MCQs. |
| `aiQueue.ts` | One shared queue for all AI calls (see below). |
| `scoring.ts` | Pure functions: clamp awards, penalties, averages, pass mark, verdict, summary, MCQ score. No AI, no database — easy to test. |
| `grading.ts` | Background grading of one answer, and calculating the final result. |
| `views.ts` | Turns database documents into safe JSON for the browser (hides rubrics and correct answers). |
| `auth.ts` / `password.ts` | bcrypt passwords, signed httpOnly session cookie. |
| `owned.ts` | "Load this only if it belongs to the logged-in user" — otherwise 404. |
| `http.ts` | Turns any error into a friendly JSON reply with the right status code. |
| `rateLimit.ts` | Per-user limit on AI routes (40 per 10 minutes). |

## How an interview flows

1. **Setup** (`POST /api/interviews`) — the server works out how many questions (length ÷ 10 s) and the domain/resume mix, then asks Gemini **once** for questions **and** a checklist (rubric) for each. Rubrics are saved and never change.
2. **Live** (`/interviews/[id]`) — the browser only gets the question text (no rubric). There is no timer. Each question is read out loud once with the browser's speech synthesis (`components/useReadAloud.ts`, no AI call), with a "Read again" button. The user can only continue after typing or speaking an answer, and the server also rejects blank answers.
3. **Answer** (`POST …/answer`) — the answer is **saved first**, marked `queued`, and the reply goes back straight away. After the reply, Next's `after()` starts grading.
4. **Grading** (`lib/grading.ts`) — empty / "I don't know" → 0 with no AI call. Otherwise one Gemini call per answer (question + rubric + this answer only, answer last, inside tags). Our code then clamps each award to 0..weight, adds them up, subtracts 10 per factual error (max 30). One retry, then `failed` (the user can press *Retry scoring*).
5. **Finish** (`POST …/finish`) — unanswered questions get 0. When every answer is `done`, the overall score (average), pass mark (by level and difficulty), verdict and summary (from rubric results) are saved.
6. **Result** (`/interviews/[id]/result`) — polls every 3 s until everything is scored.

## The AI queue (staying inside the free tier)

All Gemini calls go through `runAi()` in `lib/aiQueue.ts`:

- each tier has an **ordered list of models**; if one is busy (503), over its per-minute or daily quota (429) or unavailable (404), it is put on a cooldown and the **next model** is tried immediately;
- calls run **one at a time** in order, spaced per model by `60s ÷ requests-per-minute`;
- a model whose daily quota is used up is skipped until midnight Pacific (when Google resets it);
- if every model fails, the whole list is retried after 2 s, 4 s, 8 s; only then does the user see "busy" or "daily limit used up";
- the model that scored each answer is saved and shown on the result page;
- the state lives on `globalThis`, so it survives hot reloads in development.

## Security choices

- Passwords: bcrypt. Sessions: signed JWT in an **httpOnly** cookie (JavaScript cannot read it). The cookie has no expiry date (closing the browser logs you out) and the token lasts at most 12 hours. In development the token also records which server start it came from, so restarting `npm run dev` logs everyone out (`LOGOUT_ON_SERVER_RESTART` in `lib/config.ts`).
- Every API route except signup/login requires a session; every item is loaded with `userId` in the query, so other users' data returns 404.
- Every input is checked with Zod; every AI reply is checked with Zod before use.
- The rubric is hidden during the interview; MCQ `correctIndex` is never sent before submit.
- Resumes: only the structured, user-checked JSON is stored, plus a SHA-256 hash of the raw text. The raw text and PDF are never stored or logged. Server logs contain error messages only, never answers or resumes.
- Candidate answers are treated as data: they go last, inside `<answer>` tags, and the scoring rules tell the model to ignore instructions inside them (tested: a prompt-injection answer scored 0).
- Payments are simulated: there are no card fields anywhere.

## Things we chose not to do (and why)

- **Cache Components off** — simpler mental model for a student project.
- **No temperature** — Gemini 3.6+ ignores it; we use a fixed seed, low thinking and strict rules instead.
- **In-memory queue and rate limit** — fine for one server; a real product would use Redis or a job queue.
- **Company research off by default** — Google Search grounding is not on the free tier.
