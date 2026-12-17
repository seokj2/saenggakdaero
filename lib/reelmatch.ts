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
  shows?: string; // 릴스가 실제로 보여주는 결과물
  reason?: string; // 고른 이유
  hook?: string; // 카드에 쓸 한 줄
};

type Cand = { id: string; title: string; category: string; prompt: string; outcome?: string };

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
const MAX_VIDEO = 18 * 1024 * 1024; // inline 한도 안쪽
const MAX_UPLOAD = 150 * 1024 * 1024; // 이보다 크면 캡션만
export let lastError = ''; // 마지막 분석 실패 이유 (로그용)
const G = 'https://generativelanguage.googleapis.com';

/** 큰 영상은 Gemini 파일 API로 올리고 처리 끝날 때까지 기다림 */
async function uploadVideo(buf: Buffer, mime: string): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY!;
  const start = await fetch(`${G}/upload/v1beta/files`, {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start', 'X-Goog-Upload-Header-Content-Length': String(buf.length), 'X-Goog-Upload-Header-Content-Type': mime, 'content-type': 'application/json' },
    body: JSON.stringify({ file: { display_name: 'reel' } }),
  });
  const url = start.headers.get('x-goog-upload-url');
  if (!url) { lastError = 'upload start ' + start.status; return null; }
  const up = await fetch(url, { method: 'POST', headers: { 'X-Goog-Upload-Command': 'upload, finalize', 'X-Goog-Upload-Offset': '0', 'content-length': String(buf.length) }, body: new Uint8Array(buf) });
  const f = (await up.json().catch(() => null))?.file as { name?: string; uri?: string; state?: string } | undefined;
  if (!f?.name || !f.uri) { lastError = 'upload ' + up.status; return null; }
  for (let i = 0; i < 30 && f.state !== 'ACTIVE'; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    const g = await fetch(`${G}/v1beta/${f.name}`, { headers: { 'x-goog-api-key': key } }).then((r) => r.json()).catch(() => null);
    f.state = g?.state;
    if (f.state === 'FAILED') break;
  }
  if (f.state !== 'ACTIVE') { lastError = 'file ' + f.state; return null; }
  return f.uri;
}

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
    const { data: oc } = await sb.from('ttkk_outcomes').select('id,outcome');
    const map = Object.fromEntries(((oc as { id: string; outcome: string }[] | null) || []).map((x) => [x.id, x.outcome]));
    for (const r of out) r.outcome = map[r.id];
  }
  return out;
}

const list = (c: Cand[]) =>
  c.map((r) => `- id=${r.id} | ${r.title} | 결과물: ${r.outcome || (r.prompt || '').replace(/\s+/g, ' ').slice(0, 160)}`).join('\n');

const ASK = (c: Cand[], caption: string, withVideo: boolean) => `너는 AI 프롬프트 공유 사이트 "딸깍"의 매칭 담당이야.
사용자가 인스타 릴스를 보냈어.${withVideo ? ' 영상이 같이 첨부돼 있어. 영상 화면과 자막·음성을 먼저 보고 판단해.' : ''}

1단계: 이 릴스가 실제로 보여주는 "AI 결과물"이 뭔지 한 줄로 적어. (예: "사진을 3D 피규어로 바꾼 이미지", "말하는 3D 캐릭터 콩트 영상", "Claude로 만든 자동화 화면")
- 캡션의 홍보 문구("댓글 남기면 DM으로 보내드려요", 해시태그, 계정 홍보)는 판단 근거로 쓰지 마.
- 사람이 카메라 보고 말만 하는 영상이면, 말하는 내용이 소개하는 결과물이 뭔지로 판단해.

2단계: 아래 ㄸㄲ 목록의 "결과물" 설명과 1단계 답을 비교해서, 같은 종류의 결과물을 만드는 ㄸㄲ을 골라.
- 제목이 아니라 "결과물" 설명끼리 비교해.
- 단어가 겹친다고 고르지 마. 결과물의 종류와 만드는 방식이 같아야 해.
- 확실히 같은 게 없으면 id는 null. 억지로 고르는 것보다 null이 나아.

릴스 캡션:
"""${caption.slice(0, 2000)}"""

ㄸㄲ 목록:
${list(c)}

JSON 하나만 답해: {"ai": AI 결과물이나 AI 도구를 다루는 릴스면 true, "shows": "1단계 답", "id": "고른 id 또는 null", "confidence": 0~1, "reason": "고른(또는 안 고른) 이유 한 줄", "hook": "고른 ㄸㄲ이 있으면, 이 릴스를 본 사람에게 그 ㄸㄲ으로 뭘 만들 수 있는지 25자 안쪽 한국어 한 문장 (예: \"내 사진으로 이런 3D 콩트 영상 만들기\"), 없으면 빈 문자열", "summary": "릴스 내용 한 줄"}`;

async function gemini(parts: unknown[]): Promise<Omit<Match, 'via'> | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) { lastError = 'no key'; return null; }
  let r: Response | null = null;
  for (let i = 0; i < 2; i++) {
    r = await fetch(`${G}/v1beta/models/${MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0 } }),
    });
    if (r.ok || (r.status !== 429 && r.status < 500)) break;
    await new Promise((x) => setTimeout(x, 3000));
  }
  if (!r?.ok) { lastError = `gemini ${r?.status} ${(await r?.text().catch(() => ''))?.slice(0, 200)}`; return null; }
  const j = await r.json();
  const text: string = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
  try {
    const o = JSON.parse(text);
    return {
      shows: String(o.shows || '').slice(0, 200),
      reason: String(o.reason || '').slice(0, 300),
      hook: String(o.hook || '').slice(0, 60),
      ai: !!o.ai,
      summary: String(o.summary || '').slice(0, 200),
      id: typeof o.id === 'string' && o.id !== 'null' ? o.id : null,
      confidence: Math.max(0, Math.min(1, Number(o.confidence) || 0)),
    };
  } catch {
    return null;
  }
}

/** 영상이 있으면 항상 영상+캡션을 같이 봄. 영상을 못 받을 때만 캡션으로 */
export async function matchReel(caption: string, videoUrl?: string): Promise<Match | null> {
  const c = await candidates();
  const ids = new Set(c.map((x) => x.id));
  const clean = (m: Omit<Match, 'via'> | null, via: Match['via']): Match | null =>
    m ? { ...m, id: m.id && ids.has(m.id) ? m.id : null, via, title: c.find((x) => x.id === m.id)?.title } : null;

  lastError = '';
  if (videoUrl && /^https:\/\//.test(videoUrl)) {
    try {
      const v = await fetch(videoUrl);
      const len = Number(v.headers.get('content-length') || 0);
      if (!v.ok) lastError = 'video ' + v.status;
      else if (len > MAX_UPLOAD) lastError = 'video too big ' + len;
      else {
        const buf = Buffer.from(await v.arrayBuffer());
        const mime = (v.headers.get('content-type') || 'video/mp4').split(';')[0];
        let part: unknown = null;
        if (buf.length <= MAX_VIDEO) part = { inline_data: { mime_type: mime, data: buf.toString('base64') } };
        else if (buf.length <= MAX_UPLOAD) {
          const uri = await uploadVideo(buf, mime);
          if (uri) part = { file_data: { mime_type: mime, file_uri: uri } };
        }
        if (part) {
          const m = clean(await gemini([part, { text: ASK(c, caption, true) }]), 'video');
          if (m) return m;
        }
      }
    } catch (e) {
      lastError = 'video fetch ' + String(e).slice(0, 100);
    }
  }
  if (caption.trim().length < 10) { lastError ||= 'no caption'; return null; }
  return clean(await gemini([{ text: ASK(c, caption, false) }]), 'caption');
}

export function replyText(m: Match | null): string {
  if (!m) return '지금은 분석이 잠깐 안 돼요. 조금 뒤에 다시 보내주세요.';
  if (!m.ai) return 'AI로 만든 릴스를 보내주시면 딸깍에서 비슷한 ㄸㄲ을 찾아드려요.';
  if (matched(m)) return `이거랑 비슷한 ㄸㄲ이에요\n${m.title ? m.title + '\n' : ''}${SITE}/r/${m.id}`;
  return `아직 딱 맞는 ㄸㄲ이 없어요. 직접 해보고 된 프롬프트를 딸깍에 올려주세요.\n${SITE}/upload`;
}

const matched = (m: Match) => !!m.id && m.confidence >= (m.via === 'video' ? 0.7 : 0.85);

// 링크 대신 버튼 카드로 보내는 메시지. 실패하면 replyText로 대신 보냄.
export function replyCard(m: Match | null, img?: string): object | null {
  if (!m || !m.ai) return null;
  if (matched(m))
    return {
      attachment: {
        type: 'template',
        payload: {
          template_type: 'generic',
          elements: [
            {
              title: (m.title || '비슷한 ㄸㄲ').slice(0, 80),
              subtitle: (m.hook || '이거랑 비슷한 ㄸㄲ이에요').slice(0, 80),
              ...(img ? { image_url: img } : {}),
              default_action: { type: 'web_url', url: `${SITE}/r/${m.id}` },
              buttons: [{ type: 'web_url', url: `${SITE}/r/${m.id}#try`, title: 'ㄸㄲ!' }],
            },
          ],
        },
      },
    };
  return {
    attachment: {
      type: 'template',
      payload: {
        template_type: 'button',
        text: '아직 딱 맞는 ㄸㄲ이 없어요. 직접 해보고 된 프롬프트를 딸깍에 올려주세요.',
        buttons: [{ type: 'web_url', url: `${SITE}/upload`, title: 'ㄸㄲ 올리기' }],
      },
    },
  };
}
