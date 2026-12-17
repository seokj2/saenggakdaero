// 관리자용: 최근 DM 처리 기록 보기 (브라우저에서 로그인한 채로 열기)
import { NextResponse } from 'next/server';
import { serverClient } from '@/lib/supabase';
import { admin } from '@/lib/reelmatch';

export const dynamic = 'force-dynamic';

export async function GET() {
  const sb = await serverClient();
  const { data } = sb ? await sb.auth.getUser() : { data: { user: null } };
  const uid = data.user?.id;
  if (!sb || !uid) return NextResponse.json({ ok: false, why: '로그인 필요' }, { status: 401 });
  const { data: p } = await sb.from('profiles').select('is_admin').eq('id', uid).maybeSingle();
  if (!p?.is_admin) return NextResponse.json({ ok: false }, { status: 403 });
  const a = admin()!;
  const { data: log } = await a.from('ig_dm_log').select('created_at,reel_id,analyzed,matched,send_error').order('id', { ascending: false }).limit(10);
  const ids = (log || []).map((x) => x.reel_id).filter(Boolean);
  const { data: reels } = await a.from('ig_reels').select('reel_id,caption,result').in('reel_id', ids.length ? ids : ['-']);
  return NextResponse.json({ log, reels });
}
