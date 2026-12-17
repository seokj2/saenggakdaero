// 인스타 프로페셔널 계정 연결 (메타 통합 로그인, Instagram 로그인 호환 구성)
// 코드 없이 오면 로그인 창으로 보내고, 코드와 함께 돌아오면 계정을 확인해 프로필에 연결
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomBytes } from 'crypto';
import { serverClient } from '@/lib/supabase';
import { admin } from '@/lib/reelmatch';
import { SITE } from '@/lib/site';

export const dynamic = 'force-dynamic';

const APP_ID = '1676986186694257';
const CONFIG_ID = '2253022642298257';
const REDIRECT = `${SITE}/api/ig/connect`;
const GRAPH = 'https://graph.facebook.com/v24.0';

type IG = { id: string; username: string };

async function igAccount(token: string): Promise<IG | null> {
  const get = (path: string) => fetch(`${GRAPH}/${path}${path.includes('?') ? '&' : '?'}access_token=${encodeURIComponent(token)}`).then((r) => r.json()).catch(() => null);
  // 인스타 로그인 호환 토큰이면 /me 가 인스타 계정
  const me = await get('me?fields=id,username');
  if (me?.username) return { id: String(me.id), username: String(me.username) };
  // 페이스북 토큰이면 연결된 페이지의 인스타 비즈니스 계정
  const pages = await get('me/accounts?fields=instagram_business_account{id,username}');
  const ig = (pages?.data || []).map((p: { instagram_business_account?: IG }) => p.instagram_business_account).find(Boolean);
  return ig?.username ? { id: String(ig.id), username: String(ig.username) } : null;
}

export async function GET(req: Request) {
  const u = new URL(req.url);
  const jar = await cookies();
  const sb = await serverClient();
  const { data } = sb ? await sb.auth.getUser() : { data: { user: null } };
  const uid = data.user?.id;
  if (!uid) return NextResponse.redirect(`${SITE}/login?next=/studio`);
  const { data: prof } = await sb!.from('profiles').select('handle').eq('id', uid).maybeSingle();
  const back = (q: string) => NextResponse.redirect(`${SITE}/u/${prof?.handle || ''}?ig=${q}`);

  const code = u.searchParams.get('code');
  if (!code) {
    if (u.searchParams.get('error')) return back('cancel');
    const state = randomBytes(16).toString('hex');
    jar.set('ig_state', state, { httpOnly: true, secure: true, sameSite: 'lax', maxAge: 600, path: '/api/ig/connect' });
    const q = new URLSearchParams({ client_id: APP_ID, config_id: CONFIG_ID, redirect_uri: REDIRECT, response_type: 'code', override_default_response_type: 'true', state });
    return NextResponse.redirect(`https://www.facebook.com/dialog/oauth?${q}`);
  }

  if (!u.searchParams.get('state') || u.searchParams.get('state') !== jar.get('ig_state')?.value) return back('fail');
  jar.delete('ig_state');
  const secret = process.env.IG_APP_SECRET || process.env.META_APP_SECRET;
  if (!secret) return back('fail');
  const t = await fetch(`${GRAPH}/oauth/access_token?${new URLSearchParams({ client_id: APP_ID, client_secret: secret, redirect_uri: REDIRECT, code })}`).then((r) => r.json()).catch(() => null);
  if (!t?.access_token) { console.error('ig connect token', JSON.stringify(t).slice(0, 300)); return back('fail'); }
  const ig = await igAccount(t.access_token);
  if (!ig) return back('notpro'); // 프로페셔널 계정이 아니거나 권한을 안 줌

  const a = admin();
  if (!a) return back('fail');
  // 같은 인스타를 다른 회원이 이미 연결했으면 막음
  const { data: dup } = await a.from('profiles').select('id').eq('ig_id', ig.id).neq('id', uid).maybeSingle();
  if (dup) return back('taken');
  const { error } = await a.from('profiles').update({ insta: ig.username, ig_id: ig.id, insta_verified: true }).eq('id', uid);
  if (error) { console.error('ig connect save', error.message); return back('fail'); }
  return back('ok');
}
