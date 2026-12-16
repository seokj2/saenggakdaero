// ㄸㄲ 결과물 설명 일괄 생성. 헤더 x-key 에 IG_VERIFY_TOKEN
import { NextResponse } from 'next/server';
import { fillMissing } from '@/lib/outcomes';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function POST(req: Request) {
  const key = process.env.IG_VERIFY_TOKEN;
  if (!key || req.headers.get('x-key') !== key) return NextResponse.json({ ok: false }, { status: 403 });
  const u = new URL(req.url);
  return NextResponse.json({ ok: true, ...(await fillMissing(Number(u.searchParams.get('n')) || 8, u.searchParams.get('redo') === '1')) });
}
