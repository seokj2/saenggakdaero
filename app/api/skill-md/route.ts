// 딸깍 스킬 목록에 있는 저장소만 SKILL.md 를 대신 가져와 줌
import { NextResponse } from 'next/server';
import { getSkillMd } from '@/lib/skillmd';
import { allSkills } from '@/lib/skills';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = u.searchParams.get('id') || '';
  const skill = u.searchParams.get('skill') || '';
  const r = (await allSkills()).find((s) => s.id === id);
  if (!r || !skill) return NextResponse.json({ files: [] }, { status: 404 });
  const files = await getSkillMd(r.r, skill).catch(() => []);
  return NextResponse.json({ files }, { headers: { 'cache-control': 'public, s-maxage=86400, stale-while-revalidate=604800' } });
}
