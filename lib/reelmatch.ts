// 릴스(캡션·영상)를 보고 딸깍 안에서 제일 비슷한 ㄸㄲ을 고름. Gemini 사용.
import { createClient } from '@supabase/supabase-js';
import { OFFICIAL } from './seed';
import { SITE } from './site';

export type Match = {
  ai: boolean; // AI로 만든/AI 관련 릴스인지
  summary: string; // 릴스가 뭘 하는지 한 줄
  id: string | null; // 고른 ㄸㄲ id
  confidence: number; // 0~1
  via: 'caption' | 'video';
  title?: string;
};

type Cand = { id: string; title: string; category: string; prompt: string };

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
const MAX_VIDEO = 18 * 1024 * 1024; // inline 한도 안쪽

export function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

export async function candidates(): Promise<Cand[]> {
  const out: Cand[] = OFFICIAL.map((r) => ({ id: r.id, title: r.title, category: r.category, prompt: r.prompt }));
  const sb = admin();
  if (sb) {
    const { data } = await sb.from('recipes').select('id,title,category,prompt').order('created_at', { ascending: false }).limit(300);
    for (const r of (data as Cand[] | null) || []) out.push(r);
  }
  return out;
}

const list = (c: Cand[]) =>
  c.map((r) => `- id=${r.id} | ${r.category} | ${r.title} | ${(r.prompt || '').replace(/\s+/g, ' ').slice(0, 160)}`).join('\n');

const ASK = (c: Cand[], caption: string) => `너는 AI 프롬프트 공유 사이트 "딸깍"의 매칭 담당이야.
사용자가 인스타 릴스를 보냈어. 릴스가 보여주는 AI 결과물(사진·영상·자동화 등)과 가장 비슷한 결과를 만드는 ㄸㄲ을 아래 목록에서 하나 골라.
비슷한 게 없으면 id를 null로 해. 억지로 고르지 마.

릴스 캡션:
"""${caption.slice(0, 2000)}"""

ㄸㄲ 목록:
${list(c)}

JSON 하나만 답해: {"ai": AI로 만든 결과물이나 AI 도구를 다루는 릴스면 true, "summary": "릴스 내용 한 줄(한국어)", "id": "고른 id 또는 null", "confidence": 0~1}`;

async function gemini(parts: unknown[]): Promise<Omit<Match, 'via'> | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } }),
  });
  if (!r.ok) return null;
  const j = await r.json();
  const text: string = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
  try {
    const o = JSON.parse(text);
    return {
      ai: !!o.ai,
      summary: String(o.summary || '').slice(0, 200),
      id: typeof o.id === 'string' && o.id !== 'null' ? o.id : null,
      confidence: Math.max(0, Math.min(1, Number(o.confidence) || 0)),
    };
  } catch {
    return null;
  }
}

/** 캡션만 먼저(거의 공짜) 보고, 확신이 낮을 때만 영상을 봄 */
export async function matchReel(caption: string, videoUrl?: string): Promise<Match | null> {
  const c = await candidates();
  const ids = new Set(c.map((x) => x.id));
  const clean = (m: Omit<Match, 'via'> | null, via: Match['via']): Match | null =>
    m ? { ...m, id: m.id && ids.has(m.id) ? m.id : null, via, title: c.find((x) => x.id === m.id)?.title } : null;

  let best: Match | null = null;
  if (caption.trim().length >= 20) {
    best = clean(await gemini([{ text: ASK(c, caption) }]), 'caption');
    if (best && (!best.ai || (best.id && best.confidence >= 0.7))) return best;
  }
  if (videoUrl && /^https:\/\//.test(videoUrl)) {
    try {
      const v = await fetch(videoUrl);
      const len = Number(v.headers.get('content-length') || 0);
      if (v.ok && (!len || len <= MAX_VIDEO)) {
        const buf = Buffer.from(await v.arrayBuffer());
        if (buf.length <= MAX_VIDEO) {
          const mime = (v.headers.get('content-type') || 'video/mp4').split(';')[0];
          const m = clean(await gemini([{ inline_data: { mime_type: mime, data: buf.toString('base64') } }, { text: ASK(c, caption) }]), 'video');
          if (m) best = m;
        }
      }
    } catch {
      /* 영상 못 받으면 캡션 결과로 */
    }
  }
  return best;
}

export function replyText(m: Match | null): string {
  if (!m) return '지금은 분석이 잠깐 안 돼요. 조금 뒤에 다시 보내주세요.';
  if (!m.ai) return 'AI로 만든 릴스를 보내주시면 딸깍에서 비슷한 ㄸㄲ을 찾아드려요.';
  if (m.id && m.confidence >= 0.5) return `이거랑 비슷한 ㄸㄲ이에요\n${m.title ? m.title + '\n' : ''}${SITE}/r/${m.id}`;
  return '아직 딱 맞는 ㄸㄲ이 없어요. 요청 남겨둘게요, 올라오면 알려드릴게요.';
}
