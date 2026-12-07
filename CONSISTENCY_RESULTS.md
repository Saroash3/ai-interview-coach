# Scoring consistency results

Run on 2026-12-07T17:04:40.658Z with model list `gemini-3.8-flash, gemini-3.7-flash, gemini-3.6-flash, gemini-3.5-flash, gemini-3.5-flash-lite, gemini-3.1-flash-lite` (first model that answers is used; the model per run is shown below), seed 42, thinking level low, no temperature (ignored by Gemini 3.6+).
Question: "What is the difference between let, const and var in JavaScript?"

| Answer | Scores (5 runs) | Min | Max | Range | Mean | Std dev |
|---|---|---|---|---|---|---|
| Strong | 100, 100, 100, 100, 100 | 100 | 100 | 0 | 100 | 0 |
| Medium | 41, 41, 41, 41, 41 | 41 | 41 | 0 | 41 | 0 |
| Weak | 0, 0, 0, 0, 0 | 0 | 0 | 0 | 0 | 0 |

## Per key point

- **Strong** models: gemini-3.6-flash, gemini-3.6-flash, gemini-3.6-flash, gemini-3.6-flash, gemini-3.6-flash
- **Strong** key point results: k1: covered/covered/covered/covered/covered; k2: covered/covered/covered/covered/covered; k3: covered/covered/covered/covered/covered; k4: covered/covered/covered/covered/covered
- **Medium** models: gemini-3.6-flash, gemini-3.6-flash, gemini-3.6-flash, gemini-3.6-flash, gemini-3.6-flash
- **Medium** key point results: k1: partial/partial/partial/partial/partial; k2: partial/partial/partial/partial/partial; k3: missing/missing/missing/missing/missing; k4: partial/partial/partial/partial/partial
- **Weak** models: gemini-3.6-flash, gemini-3.6-flash, gemini-3.6-flash, gemini-3.6-flash, gemini-3.6-flash
- **Weak** key point results: k1: missing/missing/missing/missing/missing; k2: missing/missing/missing/missing/missing; k3: missing/missing/missing/missing/missing; k4: missing/missing/missing/missing/missing

## What this means

- **With the same model, scoring was fully repeatable.** All 15 runs (on `gemini-3.6-flash`, because 3.8 and 3.7 had used up their daily quota) gave identical scores and identical covered/partial/missing results for every key point. The range was 0 points for every answer.
- **The scores rank answers sensibly:** strong 100, medium 41, weak 0.
- **Limits of this test, stated honestly:**
  - It covers one question and three answers.
  - All runs used one model. Fallback can switch models, and different models may score differently; each graded answer records its model for this reason.
  - "Partial" awards about half a point's weight, so a borderline answer could still move by a few points between models.
  - Re-run `npm run consistency` on the day `gemini-3.8-flash` is available to compare.
