# AI Interview Coach

Practise realistic tech interviews and MCQ screening tests. Questions and checklists are written by Google Gemini; scores are calculated by our own code against those checklists.

University prototype (Phase 4, Product Venture Project). **Sample data only. Payments are simulated.**

## What you need

- Node.js 20 or newer (we used 24)
- A MongoDB database — a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster works
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey) (free tier is fine)

## Setup

```bash
npm install
cp .env.example .env.local      # then fill in the values (see below)
npm run seed                    # creates the demo user and sample data
npm run dev                     # http://localhost:3000
```

Log in with the demo account: **demo@interviewcoach.test / demo-password-123**

### `.env.local`

| Key | What to put |
|---|---|
| `GEMINI_API_KEY` | Your key from Google AI Studio. Never commit it. |
| `MONGODB_URI` | Your MongoDB connection string, ending in `/interview_coach`. |
| `AI_MODEL_MAIN` | Models for questions and scoring, **comma-separated, best first**, e.g. `gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite`. If one is busy or out of quota, the next is used automatically. |
| `AI_MODEL_FAST` | Models for resume reading, same format, e.g. `gemini-3.5-flash-lite,gemini-3.6-flash`. |
| `SESSION_SECRET` | A long random string. Make one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. |
| `FEEDBACK_ADMIN_EMAILS` | Comma-separated emails allowed to see `/feedback` (the testing log). |
| `ENABLE_COMPANY_RESEARCH` | `false` on the free tier. Set `true` only with a paid Gemini key (needs Google Search grounding). |

### Rate limits

Google does not publish exact free-tier limits; see yours at <https://aistudio.google.com/rate-limit> and update `AI_LIMITS` in `lib/config.ts` to match. The defaults are deliberately low.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the app in development mode. |
| `npm run build` / `npm start` | Production build and server. |
| `npm test` | Unit tests (scoring maths and Zod schemas). |
| `npm run lint` | ESLint. |
| `npm run seed` | Reset the demo user and its sample data. Safe to re-run. |
| `npm run make-admin -- <email>` | Make an account an admin (always Pro, no payment, sees the testing log). Run it without an email to list accounts; add `--remove` to undo. |
| `npx tsx --env-file=.env.local scripts/list-models.ts` | Lists the Gemini models your key can use. |
| `npm run consistency` | Scores 3 sample answers 5 times each with the real AI and writes `CONSISTENCY_RESULTS.md`. Uses 15 AI calls. |

## Main pages

`/` home · `/signup` · `/login` · `/dashboard` · `/resume` · `/interviews/new` · `/interviews/[id]` · `/interviews/[id]/result` · `/mcq/new` · `/mcq/[id]` · `/mcq/[id]/result` · `/profile` · `/about` (how scoring works) · `/pricing` · `/feedback` (team only)

## More

- `ARCHITECTURE.md` — how the pieces fit together, with a diagram.
- `BUILD_LOG.md` — what we asked the AI for at each stage, what it built, and what we had to fix.

## Privacy note

Resume text and interview answers are sent to Google's Gemini API. On the free tier Google may use this content to improve its products. Use the fake sample resume for demos and do not upload real personal data.
