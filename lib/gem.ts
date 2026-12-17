// Gemini 에 JSON 한 개를 받아옴 (서버 전용)
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

import { claude } from './claude';

const parse = (t: string) => {
  const s = t.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  try { return JSON.parse(a >= 0 ? s.slice(a, b + 1) : s) as Record<string, unknown>; } catch { return null; }
};

/** 글만 다루는 일은 Claude 먼저 (Gemini 한도는 영상 분석에 아껴 씀), 안 되면 Gemini */
export async function geminiJson(prompt: string): Promise<Record<string, unknown> | null> {
  if (process.env.ANTHROPIC_API_KEY) {
    const r = await claude(prompt + '\n\nJSON 객체 하나만 답해. 다른 말은 쓰지 마.', { model: 'claude-sonnet-5-5', max: 3000 });
    const j = r.ok ? parse(r.text) : null;
    if (j) return j;
  }
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  for (let i = 0; i < 2; i++) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } }),
    });
    if (r.ok) {
      const j = await r.json();
      const t: string = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
      try { return JSON.parse(t.replace(/^```(?:json)?\s*|\s*```$/g, '')); } catch { return null; }
    }
    if (r.status !== 429 && r.status < 500) return null;
    await new Promise((x) => setTimeout(x, 3000));
  }
  return null;
}
