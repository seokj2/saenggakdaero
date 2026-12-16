// 인스타 DM 웹훅: 릴스를 공유받으면 비슷한 ㄸㄲ 링크로 답장.
// 필요한 환경변수: IG_VERIFY_TOKEN, IG_APP_SECRET, IG_ACCESS_TOKEN, GEMINI_API_KEY, SUPABASE_SERVICE_ROLE_KEY
import { createHmac, timingSafeEqual } from 'crypto';
import { after, NextResponse } from 'next/server';
import { admin, candidates, matchReel, replyCard, replyText, type Match } from '@/lib/reelmatch';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const PER_USER_DAY = 5;
// 운영자·테스트 계정은 하루 한도 없음 (인스타 사용자 ID, 쉼표로 구분)
const NO_LIMIT = (process.env.IG_NO_LIMIT_SENDERS || '1679362250550695').split(',').map((x) => x.trim());
const ALL_DAY = 200;
const GRAPH = 'https://graph.instagram.com/v24.0';

// 메타의 주소 확인
export async function GET(req: Request) {
  const u = new URL(req.url);
  const ok = u.searchParams.get('hub.mode') === 'subscribe' && !!process.env.IG_VERIFY_TOKEN && u.searchParams.get('hub.verify_token') === process.env.IG_VERIFY_TOKEN;
  return ok ? new NextResponse(u.searchParams.get('hub.challenge') || '', { status: 200 }) : new NextResponse('forbidden', { status: 403 });
}

function signed(raw: string, sig: string | null) {
  // 메타 앱 시크릿 / 인스타 앱 시크릿 중 맞는 쪽으로 확인
  const secrets = [process.env.IG_APP_SECRET, process.env.META_APP_SECRET].filter((x): x is string => !!x);
  if (!secrets.length || !sig?.startsWith('sha256=')) return false;
  const got = Buffer.from(sig);
  return secrets.some((secret) => {
    const want = Buffer.from('sha256=' + createHmac('sha256', secret).update(raw).digest('hex'));
    return want.length === got.length && timingSafeEqual(want, got);
  });
}

type Att = { type?: string; payload?: { url?: string; title?: string; reel_video_id?: string; id?: string | number } };
type Msg = { sender?: { id?: string }; recipient?: { id?: string }; postback?: { payload?: string; title?: string }; message?: { mid?: string; is_echo?: boolean; text?: string; attachments?: Att[] } };

async function send(to: string, text: string | object, me?: string): Promise<string | null> {
  const token = process.env.IG_ACCESS_TOKEN;
  if (!token) return 'no token';
  const body = JSON.stringify({ recipient: { id: to }, message: typeof text === 'string' ? { text } : text });
  const id = me || process.env.IG_ACCOUNT_ID || 'me';
  const hosts = [`https://graph.facebook.com/v24.0/${id}/messages`, `${GRAPH}/${id}/messages`];
  let err = '';
  for (const url of hosts) {
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body });
      if (r.ok) return null;
      err += `${new URL(url).host} ${r.status} ${(await r.text()).slice(0, 300)} | `;
    } catch (e) {
      err += `${new URL(url).host} ${String(e).slice(0, 100)} | `;
    }
  }
  console.error('ig send failed', err);
  return err || 'unknown';
}

// DM 첫 화면 버튼. 인스턴스마다 한 번 등록 (같은 값이면 그대로 덮어씀)
const ICE = [
  { question: '릴스로 프롬프트 찾기', payload: 'HOW' },
  { question: '오늘의 ㄸㄲ', payload: 'TODAY' },
  { question: '딸깍 사이트 가기', payload: 'SITE' },
];
let iceDone = false;
async function ensureIce(me?: string) {
  const token = process.env.IG_ACCESS_TOKEN;
  if (iceDone || !token || !me) return;
  const body = JSON.stringify({ platform: 'instagram', ice_breakers: [{ locale: 'default', call_to_actions: ICE }] });
  for (const host of ['https://graph.facebook.com/v24.0', GRAPH]) {
    try {
      const r = await fetch(`${host}/${me}/messenger_profile`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body });
      if (r.ok) { iceDone = true; return; }
      console.error('ice breakers', host, r.status, (await r.text()).slice(0, 300));
    } catch (e) {
      console.error('ice breakers', host, String(e).slice(0, 100));
    }
  }
}

const card = (title: string, subtitle: string, url: string, button: string) => ({
  attachment: { type: 'template', payload: { template_type: 'generic', elements: [{ title: title.slice(0, 80), subtitle, buttons: [{ type: 'web_url', url, title: button }] }] } },
});

async function postback(from: string, payload: string, me?: string) {
  if (payload === 'HOW') return send(from, '보고 따라 하고 싶은 AI 릴스에서 공유 버튼을 눌러 이 DM으로 보내주세요. 비슷한 ㄸㄲ을 찾아드려요.', me);
  if (payload === 'SITE') return send(from, card('딸깍', 'AI 잘 쓰는 사람이 만든 걸 그대로 딸깍', SITE, '딸깍 열기'), me);
  if (payload === 'TODAY') {
    const c = await candidates();
    if (!c.length) return send(from, SITE, me);
    const x = c[Math.floor(Date.now() / 864e5) % c.length];
    return send(from, card(x.title, '오늘의 ㄸㄲ', `${SITE}/r/${x.id}`, 'ㄸㄲ 보기'), me);
  }
}

async function handle(m: Msg) {
  const from = m.sender?.id;
  const me = m.recipient?.id;
  await ensureIce(me);
  if (from && m.postback?.payload) return void (await postback(from, m.postback.payload, me));
  const msg = m.message;
  if (!from || !msg || msg.is_echo) return;
  const reel = msg.attachments?.find((a) => a.type === 'ig_reel' || a.type === 'reel');
  if (!reel) {
    if (msg.text) await send(from, '인스타에서 AI 릴스를 이 DM으로 공유해 주시면, 딸깍에서 비슷한 ㄸㄲ을 찾아 링크로 보내드려요.', me);
    return;
  }
  const sb = admin();
  const reelId = String(reel.payload?.reel_video_id || reel.payload?.id || '');
  const caption = reel.payload?.title || '';
  const day = new Date(Date.now() - 864e5).toISOString();

  // 같은 릴스는 저장된 결과 재사용
  let result: Match | null = null;
  if (sb && reelId) {
    const { data } = await sb.from('ig_reels').select('result').eq('reel_id', reelId).maybeSingle();
    if (data?.result && (data.result as Match).shows !== undefined) result = data.result as Match; // 옛 방식 결과는 다시 분석
  }
  if (!result && sb) {
    const [{ count: mine }, { count: all }] = await Promise.all([
      sb.from('ig_dm_log').select('*', { count: 'exact', head: true }).eq('sender', from).eq('analyzed', true).gte('created_at', day),
      sb.from('ig_dm_log').select('*', { count: 'exact', head: true }).eq('analyzed', true).gte('created_at', day),
    ]);
    if ((mine ?? 0) >= PER_USER_DAY && !NO_LIMIT.includes(from)) return send(from, '오늘은 여기까지 찾아드릴 수 있어요. 내일 다시 보내주세요.', me);
    if ((all ?? 0) >= ALL_DAY) return send(from, '오늘 요청이 많아서 잠깐 쉬어요. 내일 다시 보내주세요.', me);
  }
  const fresh = !result;
  if (fresh) result = await matchReel(caption, reel.payload?.url);
  if (sb) {
    if (fresh && result && reelId) await sb.from('ig_reels').upsert({ reel_id: reelId, caption: caption.slice(0, 2000), result });
  }
  const card = replyCard(result);
  let err = card ? await send(from, card, me) : 'no card';
  if (err) err = (card ? 'card: ' + err + ' / ' : '') + ((await send(from, replyText(result), me)) || 'text ok');
  if (sb) await sb.from('ig_dm_log').insert({ sender: from, reel_id: reelId || null, analyzed: fresh && !!result, matched: result?.id ?? null, send_error: err });
}

export async function POST(req: Request) {
  const raw = await req.text();
  if (!signed(raw, req.headers.get('x-hub-signature-256'))) return new NextResponse('bad signature', { status: 401 });
  let body: { object?: string; entry?: { messaging?: Msg[] }[] };
  try {
    body = JSON.parse(raw);
  } catch {
    return new NextResponse('bad json', { status: 400 });
  }
  const msgs = (body.entry || []).flatMap((e) => e.messaging || []);
  after(async () => {
    for (const m of msgs) await handle(m).catch(() => {});
  });
  return NextResponse.json({ ok: true });
}
