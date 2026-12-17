// 깃허브에서 새 스킬 저장소를 모아 자동 검사 + 한국어 설명을 붙여 skills_extra 에 넣음
import { SKILLS, SKILL_CATS } from './seed';
import { admin } from './sbadmin';
import { geminiJson } from './gem';

const GH = 'https://api.github.com';
const RAW = 'https://raw.githubusercontent.com';
const TOPICS = ['claude-skills', 'agent-skills', 'claude-code-skills', 'claude-skill'];
export const AUTO_LIVE_STARS = 1000; // 이 이상 + 검사 통과 + 초보자 점수 0.5 이상이면 바로 공개
const MIN_STARS = 200;

const gh = (): Record<string, string> => {
  const h: Record<string, string> = { accept: 'application/vnd.github+json', 'user-agent': 'ttalkkak' };
  if (process.env.GITHUB_TOKEN) h.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
};

type Repo = { full_name: string; stargazers_count: number; description: string | null; license: { spdx_id?: string } | null; pushed_at: string; fork: boolean; archived: boolean; default_branch: string };

async function search(): Promise<Repo[]> {
  const out = new Map<string, Repo>();
  for (const t of TOPICS) {
    const r = await fetch(`${GH}/search/repositories?q=${encodeURIComponent(`topic:${t} stars:>=${MIN_STARS} archived:false fork:false`)}&sort=stars&per_page=50`, { headers: gh(), cache: 'no-store' });
    if (!r.ok) continue;
    const j = (await r.json()) as { items?: Repo[] };
    for (const it of j.items || []) out.set(it.full_name.toLowerCase(), it);
  }
  return [...out.values()].sort((a, b) => b.stargazers_count - a.stargazers_count);
}

const raw = async (repo: string, branch: string, path: string) => {
  const r = await fetch(`${RAW}/${repo}/${branch}/${path.split('/').map(encodeURIComponent).join('/')}`, { cache: 'no-store' });
  return r.ok ? await r.text() : '';
};

function front(md: string) {
  const m = md.match(/^---\s*\n([\s\S]*?)\n---/);
  const get = (k: string) => m?.[1].match(new RegExp(`^${k}:\\s*["']?(.+?)["']?\\s*$`, 'm'))?.[1] || '';
  return { name: get('name'), description: get('description') };
}

const RISKY = /(curl[^\n|]*\|\s*(ba)?sh|wget[^\n|]*\|\s*(ba)?sh|rm\s+-rf\s+[~/]|base64\s+-d[^\n]*\|\s*(ba)?sh|eval\s*\(\s*atob)/i;

async function inspect(repo: Repo) {
  const branch = repo.default_branch || 'HEAD';
  const tr = await fetch(`${GH}/repos/${repo.full_name}/git/trees/${branch}?recursive=1`, { headers: gh(), cache: 'no-store' });
  const tree = tr.ok ? (((await tr.json()) as { tree?: { path: string; type: string }[] }).tree || []) : [];
  const mds = tree.filter((t) => t.type === 'blob' && /(^|\/)SKILL\.md$/i.test(t.path)).map((t) => t.path);
  const skills: { name: string; description: string; risky: boolean }[] = [];
  for (const p of mds.slice(0, 12)) {
    const t = await raw(repo.full_name, branch, p);
    const f = front(t);
    skills.push({ name: f.name || p.split('/').slice(-2, -1)[0] || repo.full_name.split('/')[1], description: f.description.slice(0, 200), risky: RISKY.test(t) });
  }
  const readme = (await raw(repo.full_name, branch, 'README.md')).slice(0, 5000);
  const days = (Date.now() - new Date(repo.pushed_at).getTime()) / 864e5;
  const checks = {
    skillMd: mds.length,
    license: repo.license?.spdx_id || null,
    pushedDays: Math.round(days),
    risky: skills.some((s) => s.risky),
    stars: repo.stargazers_count,
  };
  const ok = checks.skillMd > 0 && !checks.risky && checks.pushedDays <= 180 && !!checks.license && checks.license !== 'NOASSERTION';
  return { skills, readme, checks: { ...checks, ok } };
}

async function describe(repo: Repo, skills: { name: string; description: string }[], readme: string) {
  const cats = SKILL_CATS.filter((c) => c !== '전체').join(', ');
  return geminiJson(`AI 스킬(Claude Code 등에서 쓰는 SKILL.md 묶음)을 한국 초보자에게 소개하는 사이트 "딸깍"의 목록에 넣을 설명을 써.
과장·홍보 문구 없이 사실만, 쉬운 한국어로. 개발 용어는 풀어서.

저장소: ${repo.full_name}
설명: ${repo.description || ''}
들어있는 스킬:
${skills.map((s) => `- ${s.name}: ${s.description}`).join('\n')}

README 일부:
"""${readme}"""

JSON 하나만:
{"ko": "무엇을 하는 스킬인지 25자 안쪽 한 줄", "about": "초보자용 소개 두 문장", "use": ["이럴 때 써요 3개, 각 20자 안쪽"], "need": "쓰려면 필요한 것 한 줄 (예: Claude Code 같은 개발 환경)", "cat": "${cats} 중 하나", "kw": "검색용 한국어 키워드 6~10개를 띄어쓰기로", "sk": [["스킬 이름", "그 스킬이 하는 일 한국어 한 줄"], ...최대 12개], "beginner": 0~1 (개발자가 아니어도 쓸모 있는 정도)}`);
}

/** 새 저장소를 최대 limit 개 처리. 처리 결과 요약을 돌려줌 */
export async function collect(limit = 6) {
  const sb = admin();
  if (!sb) return { error: 'no db' };
  const { data: have } = await sb.from('skills_extra').select('r');
  const known = new Set([...SKILLS.map((s) => s.r.toLowerCase()), ...((have || []) as { r: string }[]).map((x) => x.r.toLowerCase())]);
  const fresh = (await search()).filter((r) => !known.has(r.full_name.toLowerCase()));
  const done: { r: string; status: string }[] = [];
  for (const repo of fresh.slice(0, limit)) {
    const { skills, readme, checks } = await inspect(repo);
    const id = 'a-' + repo.full_name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    if (!checks.skillMd) {
      await sb.from('skills_extra').upsert({ id, r: repo.full_name, st: repo.stargazers_count, status: 'rejected', source: 'github', checks: { ...checks, why: 'SKILL.md 없음' } });
      done.push({ r: repo.full_name, status: 'rejected' });
      continue;
    }
    const d = await describe(repo, skills, readme);
    if (!d) continue; // 다음 실행 때 다시
    const beginner = Number(d.beginner) || 0;
    const live = checks.ok && repo.stargazers_count >= AUTO_LIVE_STARS && beginner >= 0.5;
    const cat = SKILL_CATS.includes(String(d.cat)) && d.cat !== '전체' ? String(d.cat) : '스킬 모음집';
    await sb.from('skills_extra').upsert({
      id, r: repo.full_name, st: repo.stargazers_count, source: 'github',
      ko: String(d.ko || '').slice(0, 60), about: String(d.about || '').slice(0, 400),
      use: (Array.isArray(d.use) ? d.use : []).map(String).slice(0, 3), need: String(d.need || '').slice(0, 120),
      cat, kw: String(d.kw || '').slice(0, 200),
      sk: (Array.isArray(d.sk) ? d.sk : skills.map((s) => [s.name, s.description])).slice(0, 12).map((x) => [String((x as string[])[0]), String((x as string[])[1] || '')]),
      status: live ? 'live' : 'pending', checks: { ...checks, beginner },
    });
    done.push({ r: repo.full_name, status: live ? 'live' : 'pending' });
  }
  return { found: fresh.length, done };
}
