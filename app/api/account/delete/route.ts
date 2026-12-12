// 회원 탈퇴: 로그인한 본인만. 올린 파일을 지우고 계정을 지우면 프로필·ㄸㄲ·댓글 등은 함께 삭제돼요.
import { SITE } from '@/lib/site';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { serverClient } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const site = SITE;
  const origin = req.headers.get('origin');
  if (site && origin && origin !== site && !origin.endsWith('.vercel.app') && origin !== 'https://ttalkkak.studio') return NextResponse.json({ ok: false }, { status: 403 });
  const sb = await serverClient();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!sb || !url || !key) return NextResponse.json({ ok: false }, { status: 500 });
  const { data } = await sb.auth.getUser();
  const uid = data.user?.id;
  if (!uid) return NextResponse.json({ ok: false }, { status: 401 });
  const admin = createClient(url, key, { auth: { persistSession: false } });
  // 내 폴더 파일 삭제
  for (let i = 0; i < 20; i++) {
    const { data: files } = await admin.storage.from('media').list(uid, { limit: 100 });
    if (!files?.length) break;
    await admin.storage.from('media').remove(files.map((f) => `${uid}/${f.name}`));
  }
  const { error } = await admin.auth.admin.deleteUser(uid);
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  await sb.auth.signOut().catch(() => {});
  return NextResponse.json({ ok: true });
}
