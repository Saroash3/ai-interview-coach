// ============================================================
// scripts/score-consistency.ts   —   npm run consistency
// How stable is AI scoring? We score 3 fixed answers (strong, medium, weak)
// to the same question 5 times each, using the real scoring pipeline
// (Gemini + our checks), and report the spread HONESTLY.
// Uses 15 AI calls. Results are printed and saved to CONSISTENCY_RESULTS.md.
// ============================================================

import { writeFileSync } from 'node:fs';
import { scoreAnswer } from '../lib/ai';
import { AI_MODELS, SCORING_SEED } from '../lib/config';
import { checkAwards, questionScore, type RubricPoint } from '../lib/scoring';

const RUNS = 5;
const QUESTION = 'What is the difference between let, const and var in JavaScript?';
const RUBRIC: RubricPoint[] = [
  { id: 'k1', point: 'var is function-scoped; let and const are block-scoped', weight: 35 },
  { id: 'k2', point: 'const cannot be reassigned (but objects can still be changed)', weight: 30 },
  { id: 'k3', point: 'var is hoisted and initialised as undefined; let/const are in the temporal dead zone', weight: 20 },
  { id: 'k4', point: 'Recommends const by default, let when reassigning, avoiding var', weight: 15 },
];
const ANSWERS = [
  { label: 'Strong', text: 'var is function scoped and hoisted as undefined. let and const are block scoped and sit in the temporal dead zone until declared. const cannot be reassigned, though an object it points to can still be mutated. I use const by default and let only when I need to reassign.' },
  { label: 'Medium', text: 'let and const are newer and block scoped, var is the old way. const means you cannot change the value. I mostly use const.' },
  { label: 'Weak', text: 'They are all ways to make variables. const is faster than let.' },
];

function stats(xs: number[]) {
  const mean = xs.reduce((s, x) => s + x, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((s, x) => s + (x - mean) ** 2, 0) / xs.length);
  return { min: Math.min(...xs), max: Math.max(...xs), range: Math.max(...xs) - Math.min(...xs), mean: Math.round(mean * 10) / 10, sd: Math.round(sd * 10) / 10 };
}

async function main() {
  const lines: string[] = [
    `# Scoring consistency results`,
    ``,
    `Run on ${new Date().toISOString()} with model list \`${AI_MODELS.main.join(', ')}\` (first model that answers is used; the model per run is shown below), seed ${SCORING_SEED}, thinking level low, no temperature (ignored by Gemini 3.6+).`,
    `Question: "${QUESTION}"`,
    ``,
    `| Answer | Scores (${RUNS} runs) | Min | Max | Range | Mean | Std dev |`,
    `|---|---|---|---|---|---|---|`,
  ];
  const detail: string[] = [];

  for (const a of ANSWERS) {
    const scores: number[] = [];
    const usedModels: string[] = [];
    const perPoint: Record<string, string[]> = {};
    for (let run = 1; run <= RUNS; run++) {
      try {
        const ai = await scoreAnswer({ type: 'domain', question: QUESTION, rubric: RUBRIC, answer: a.text });
        const checked = checkAwards(RUBRIC, ai.keyPoints);
        const score = questionScore(checked, ai.factualErrors.length);
        scores.push(score);
        usedModels.push(ai.model);
        for (const p of checked) (perPoint[p.id] ??= []).push(p.result);
        console.log(`${a.label} run ${run}: ${score} (${ai.model})`);
      } catch (err) {
        console.log(`${a.label} run ${run}: FAILED (${(err as Error).message.slice(0, 120)})`);
      }
    }
    if (scores.length === 0) {
      lines.push(`| ${a.label} | all runs failed | | | | | |`);
      continue;
    }
    const s = stats(scores);
    lines.push(`| ${a.label} | ${scores.join(', ')} | ${s.min} | ${s.max} | ${s.range} | ${s.mean} | ${s.sd} |`);
    detail.push(`- **${a.label}** models: ${usedModels.join(', ')}`);
    detail.push(`- **${a.label}** key point results: ` + Object.entries(perPoint).map(([id, rs]) => `${id}: ${rs.join('/')}`).join('; '));
  }

  lines.push('', '## Per key point', '', ...detail, '', '## What this means', '', 'Fill in after reading the numbers: a range of 0–5 points is stable; above 10 means the rubric wording or rules need work.');
  writeFileSync('CONSISTENCY_RESULTS.md', lines.join('\n') + '\n');
  console.log('\n' + lines.join('\n'));
}

main().catch((err) => {
  console.error('Consistency script failed:', (err as Error).message);
  process.exit(1);
});
