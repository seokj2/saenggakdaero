// 관리자용: 메타 연결 전에 릴스 캡션·영상 주소로 매칭을 시험해봄
import { NextResponse } from 'next/server';
import { serverClient } from '@/lib/supabase';
import { matchReel, replyText } from '@/lib/reelmatch';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: Request) {
  const sb = await serverClient();
  const { data } = sb ? await sb.auth.getUser() : { data: { user: null } };
  const uid = data.user?.id;
  if (!sb || !uid) return NextResponse.json({ ok: false }, { status: 401 });
  const { data: p } = await sb.from('profiles').select('is_admin').eq('id', uid).maybeSingle();
  if (!p?.is_admin) return NextResponse.json({ ok: false }, { status: 403 });
  const b = (await req.json().catch(() => ({}))) as { caption?: string; videoUrl?: string };
  const m = await matchReel(String(b.caption || ''), b.videoUrl ? String(b.videoUrl) : undefined);
  return NextResponse.json({ ok: true, match: m, reply: replyText(m), gemini: !!process.env.GEMINI_API_KEY });
}
