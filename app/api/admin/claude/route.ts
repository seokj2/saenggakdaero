// 관리자: Claude API 연결 확인
import { NextResponse } from 'next/server';
import { claude } from '@/lib/claude';
import { isAdmin } from '@/lib/isadmin';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 403 });
  const r = await claude('한 단어로만 답해: 딸깍', { max: 20 });
  return NextResponse.json(r);
}
