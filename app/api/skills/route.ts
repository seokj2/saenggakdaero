// 올리기 화면 등에서 쓰는 스킬 이름 목록
import { NextResponse } from 'next/server';
import { allSkills } from '@/lib/skills';

export const dynamic = 'force-dynamic';

export async function GET() {
  const list = (await allSkills()).map((s) => ({ id: s.id, r: s.r, ko: s.ko, sk: s.sk }));
  return NextResponse.json({ list }, { headers: { 'cache-control': 'public, s-maxage=300' } });
}
