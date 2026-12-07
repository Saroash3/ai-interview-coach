// scripts/list-models.ts — prints the Gemini models your API key can use for generateContent.
//   npx tsx --env-file=.env.local scripts/list-models.ts
import { GoogleGenAI } from '@google/genai';

async function main() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const pager = await ai.models.list();
  for await (const m of pager) {
    if (m.supportedActions?.includes('generateContent')) console.log(m.name?.replace('models/', ''));
  }
}
main().catch((e) => console.error('Failed:', (e as Error).message.slice(0, 200)));
