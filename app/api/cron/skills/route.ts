// 하루 한 번 새 스킬 저장소 수집 (Vercel 크론). 관리자는 관리 페이지에서 직접 돌릴 수 있음
import { NextResponse } from 'next/server';
import { collect } from '@/lib/collect';
import { isAdmin } from '@/lib/isadmin';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(req: Request) {
  const cron = !!process.env.CRON_SECRET && req.headers.get('authorization') === `Bearer ${process.env.CRON_SECRET}`;
  if (!cron && !(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, ...(await collect(cron ? 25 : 6)) });
}
