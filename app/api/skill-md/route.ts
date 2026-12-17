// 딸깍 스킬 목록에 있는 저장소만 SKILL.md 를 대신 가져와 줌
import { NextResponse } from 'next/server';
import { getSkillMd, skillNames } from '@/lib/skillmd';
import { allSkills } from '@/lib/skills';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const id = u.searchParams.get('id') || '';
  const skill = u.searchParams.get('skill') || '';
  const r = (await allSkills()).find((s) => s.id === id);
  if (!r || !skill) return NextResponse.json({ files: [] }, { status: 404 });
  const files = await getSkillMd(r.r, skill).catch(() => []);
  // 목록의 스킬 이름이 저장소와 안 맞으면, 저장소에 실제로 있는 스킬 이름을 같이 알려줌
  const available = files.length ? [] : await skillNames(r.r).catch(() => []);
  return NextResponse.json({ files, available }, { headers: { 'cache-control': 'public, s-maxage=86400, stale-while-revalidate=604800' } });
}
