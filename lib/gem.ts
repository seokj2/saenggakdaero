// Gemini 에 JSON 한 개를 받아옴 (서버 전용)
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';

export async function geminiJson(prompt: string): Promise<Record<string, unknown> | null> {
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
