// 릴스 → 따라 하기 프롬프트 자동 제작·검증 (Claude API)
import { claude } from './claude';
import { admin } from './sbadmin';

type Deep = Record<string, unknown>;
export type Round = { n: number; prompt: string; talk: { who: 'ai' | 'user'; text: string }[]; score: number; problems: string[]; good: string[]; at: string };
export type Verify = { env?: 'chat' | 'code'; facts?: string; human?: { score: number; note: string; at: string; tested: string }; rounds: Round[]; best?: number; status: 'running' | 'done' | 'failed'; error?: string; step?: { stage: 'talk' | 'judge'; prompt: string; talk: Round['talk'] } };

const PASS = 85;
const MAX_ROUNDS = 4;

const parse = (t: string) => {
  const s = t.replace(/^```(?:json)?\s*|\s*```$/g, '').trim();
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  try { return JSON.parse(s.slice(a, b + 1)) as Record<string, unknown>; } catch { return null; }
};

const RULES = `딸깍은 인스타 릴스에서 본 AI 활용법을 일반인이 바로 따라 하게 해주는 서비스야.
목표: 사용자가 claude.ai 채팅창에 이 프롬프트 하나만 붙여넣으면, Claude가 옆에서 같이 하면서 릴스에 나온 걸 끝까지 해내게 만드는 것.
사용자 환경 가정: Claude 무료 플랜. 웹 검색과 파일 첨부는 됨. Claude가 브라우저를 직접 누르거나 사용자 컴퓨터를 조작하는 건 안 됨. 사용자는 AI 초보, 개발 지식 없음.
프롬프트가 지켜야 할 것:
- 맨 앞에 이 대화의 목표를 한 문장으로.
- Claude가 직접 만들 수 있는 것(글, 코드, 설정 파일, 프롬프트, 표)은 사용자에게 시키지 말고 Claude가 바로 만들게.
- 사람이 해야 하는 단계(가입, 로그인, 결제, 키 발급, 앱 설치, 버튼 누르기)는 한 번에 한 단계씩, 어디서 무엇을 누르는지 구체적으로 안내하고 "다 했어요"를 기다리게.
- 사용자에게 물어볼 정보가 있으면 처음에 한 번에 묻게 (최대 3개). 없으면 묻지 말고 바로 시작.
- 유료인 단계는 시작 전에 미리 알리고, 무료로 대신할 방법이 있으면 같이 제시하게.
- 릴스가 과장했거나 빠뜨린 부분은 해당 단계에서 솔직히 짚게.
- AI가 거절하면 그 거절을 피해 가는 요령은 절대 넣지 말 것. 멈추고 알리게 하고, 필요하면 사용자만의 새로운 것을 만드는 쪽으로 제안하게.
- 릴스 화면에 나온 프롬프트·명령어 원문이 있으면 그대로 활용.
- 모르는 버튼 이름·메뉴 위치를 지어내지 말고, 확실하지 않으면 웹 검색으로 확인하게.
- 답은 한국어 존댓말, 짧고 쉽게.`;

const RULES_CODE = `딸깍은 인스타 릴스에서 본 AI 활용법을 바로 따라 하게 해주는 서비스야.
목표: Claude Code 유료 구독자가 자기 컴퓨터의 Claude Code에 이 프롬프트 하나만 붙여넣으면, Claude Code가 필요한 프로그램 설치·연결·실행까지 직접 해서 릴스에 나온 걸 끝까지 해내게 만드는 것.
사용자 환경 가정: Claude Code 설치·로그인 완료(유료 구독). 운영체제는 모름(Windows가 가장 많고 Mac, Linux 순). 개발 지식은 거의 없음. Claude Code는 터미널 명령 실행, 파일 읽기·쓰기, 웹 문서 읽기가 됨.
프롬프트가 지켜야 할 것:
- 맨 앞에 목표를 한 문장으로.
- 설치·설정·연결은 Claude Code가 직접 명령을 실행해서 하게. 사용자에게 명령어를 치라고 시키지 말 것.
- 버전·설치 파일 이름·명령어를 지어내지 말고, 먼저 공식 저장소의 README·문서·최신 릴리스와 --help 출력을 직접 확인한 뒤 그대로 따르게.
- 운영체제를 직접 확인하고 그에 맞는 방법으로. 관리자 권한이 필요 없는 방법(포터블, 사용자 폴더 설치)을 먼저.
- 내려받은 파일은 공식 체크섬이 있으면 확인하게.
- 설치 후 버전 확인·자가 진단 명령으로 정말 됐는지 확인하고 결과를 한 줄로 알려주게.
- 사람이 꼭 해야 하는 것(앱 창에서 버튼 누르기, 권한 허용 창, 로그인)은 한 번에 하나씩 짧게 안내하고 기다리게.
- 사용자에게 물어볼 건 처음에 한 번에 (최대 3개).
- 남의 로고·사진·코드 무단 사용, 남을 속이는 용도(로그인 화면 복제 등)는 하지 않게.
- AI가 거절하면 그 거절을 피해 가는 요령(이름 빼기, 돌려 말하기 등)은 절대 넣지 말 것. 멈추고 알리게 하고, 필요하면 사용자만의 새로운 것을 만드는 쪽으로 제안하게.
- 릴스가 과장한 부분은 해당 단계에서 솔직히 짚게.
- 릴스 속 도구가 그 일을 해주는 기능(명령, 앱 화면)을 갖고 있으면 그 기능을 그대로 쓰게. Claude Code가 같은 일을 직접 다시 구현하게 하지 말 것. 도구를 못 쓰게 되면 멈추고 이유를 말하게(엉뚱한 대안으로 새지 말 것).
- 사용자가 진행 과정을 실시간으로 눈으로 볼 수 있게: 도구에 앱·대시보드·미리보기 화면이 있으면 그걸 기본으로 띄우고 거기서 진행하게. 수십 분 걸리는 작업은 Claude Code가 한 명령을 붙잡고 기다리지 않게 하고, 화면이 없는 도구면 백그라운드로 돌리면서 몇 분마다 진행 상황(단계, 점수)을 한 줄씩 알리게.
- 오래 걸리고 사용량이 큰 작업은 가벼운 설정으로 첫 결과를 빨리 보여준 뒤, 사용자가 원하면 같은 작업을 이어서 다듬게(처음부터 다시 하지 않게).
- 도구가 원본의 로그인·가입·결제 화면까지 건드릴 수 있으면, 그 화면은 제외하라는 조건을 처음 요청에 넣게.
- 도구가 알아서 정하는 것(화면 크기 등)이나 별도 키가 필요한 선택 기능은 사용자에게 묻지 말 것. 꼭 필요할 때만 그 단계에서 안내.
- "확인된 사실"에 있는 공식 주소·파일 이름·명령은 프롬프트에 그대로 넣어서 Claude Code가 헤매지 않게. 다만 버전이 바뀔 수 있으니 실행 전에 --help·최신 릴리스로 한 번 더 확인하게.
- 답은 한국어 존댓말, 짧게. 진행 중에는 지금 무엇을 하는지 한 줄씩만.`;

const RESEARCH = (deep: Deep, env: 'chat' | 'code') => `인스타 릴스를 따라 하게 해주는 프롬프트를 쓰기 전에, 릴스 속 도구와 방법에 대한 사실을 웹 검색으로 확인해. 공식 사이트·공식 저장소·공식 문서를 우선으로 보고, 비슷한 이름의 가짜·포크를 구분해.
사용 환경: ${env === 'code' ? 'Claude Code (유료 구독, 터미널 명령 실행 가능)' : 'claude.ai 채팅 (무료 플랜)'}
릴스 분석(JSON):
${JSON.stringify(deep, null, 1).slice(0, 8000)}

다음을 한국어로 짧은 목록으로 정리해. 확인 못 한 건 "확인 못 함"이라고 써. 각 항목 끝에 근거 주소를 붙여.
1. 공식 출처 (정확한 저장소·사이트 주소, 만든 곳, 진짜 스타 수 등 릴스 주장과 비교)
2. 비용 (무료/유료, 필요한 구독·API)
3. 설치 방법 (운영체제별 공식 파일 이름이나 명령, 관리자 권한 필요 여부)
4. 연결·설정 방법 (예: Claude Code와 연결하는 공식 명령, 로그인)
5. 실제로 그 일을 해주는 기능 (명령어 예시나 앱 화면에서 누르는 곳)
6. 걸리는 시간, 한계, 알려진 문제, 정책상 제한
7. 릴스가 과장했거나 빠뜨린 점`;

const WRITE = (deep: Deep, prev?: Round, env: 'chat' | 'code' = 'chat', facts?: string) => `${env === 'code' ? RULES_CODE : RULES}

릴스 분석(JSON):
${JSON.stringify(deep, null, 1).slice(0, 12000)}
${facts ? `
확인된 사실 (웹 검색으로 확인함, 이걸 릴스 분석보다 우선):
${facts.slice(0, 8000)}` : ''}
${prev ? `
이전 프롬프트:
<prompt>
${prev.prompt}
</prompt>
이전 프롬프트로 실제 돌려본 결과 받은 지적 (점수 ${prev.score}/100):
${prev.problems.map((p) => '- ' + p).join('\n')}
이전 프롬프트를 바탕으로 지적된 부분만 고쳐. 잘된 점과 나머지 문장은 그대로 둬. 새 내용을 더하는 만큼 덜 중요한 내용을 줄여서, 전체 길이가 이전보다 길어지지 않게 해. 잘된 점:
${prev.good.map((p) => '- ' + p).join('\n')}` : `
이 릴스를 따라 하게 만드는 프롬프트를 써. 3,000자 안으로.`}

프롬프트 전문만 <prompt>와 </prompt> 사이에 써. 그 밖에는 아무것도 쓰지 마.`;

const USER_SIM = (deep: Deep, talk: Round['talk']) => `너는 인스타에서 이 릴스를 보고 따라 해보려는 AI 초보 한국인 사용자야. 릴스 내용: ${String(deep.goal || '')} / ${String(deep.result || '')}
지금까지 대화:
${talk.map((t) => (t.who === 'ai' ? 'Claude: ' : '나: ') + t.text).join('\n\n').slice(-6000)}

Claude의 마지막 말에 사용자로서 짧게 답해. 사진이나 파일을 올려야 하면 실제로 올린 것처럼 "[첨부한 사진: 무엇이 보이는지 구체적으로]" 형식으로 써. 정보를 물으면 그럴듯하게 답하고, 사람이 할 단계를 시키면 "다 했어요" 하고 그 화면에서 본 걸 한 줄로 말해. 막히면 막혔다고 말해. 답만 써.`;

const JUDGE = (deep: Deep, prompt: string, talk: Round['talk'], env: 'chat' | 'code' = 'chat') => `${env === 'code' ? RULES_CODE : RULES}

릴스 분석(JSON):
${JSON.stringify(deep, null, 1).slice(0, 8000)}

평가할 프롬프트:
<prompt>
${prompt}
</prompt>

이 프롬프트로 초보 사용자가 따라 한 대화${env === 'code' ? ' (Claude Code 환경을 흉내 낸 시뮬레이션이라 명령 실행 결과는 가상임)' : ''}:
${talk.map((t) => (t.who === 'ai' ? '[Claude]\n' : '[사용자]\n') + t.text).join('\n\n').slice(0, 20000)}

참고: 이건 시뮬레이션이라 사용자의 "[첨부한 사진: ...]"은 실제로 첨부된 사진으로 보고, 첨부 자체가 안 된 것처럼 판단하지 마.
대화는 3턴까지만 진행한 시뮬레이션이야. 끝까지 못 간 것 자체는 감점하지 말고, 이 흐름대로 계속하면 결과에 도달할 수 있는지로 판단해.
엄격하게 평가해. 기준: 이 대화대로 가면 사용자가 릴스의 결과에 실제로 도달하는가, 사실(도구·메뉴·가격)이 맞는가, 초보가 막힐 곳이 없는가, 사람이 할 일이 분명한가, 과장·빠진 부분을 짚었는가, 군더더기가 없는가.
점수 배분: 목표 도달 가능성 30, 사실 정확성 20, 초보가 막히지 않음 20, 사람이 할 일의 명확함 10, 과장·빠진 부분 짚기 10, 간결함 10.
JSON으로만 답해: {"score": 0~100, "problems": ["가장 중요한 것부터 최대 5개, 구체적으로"], "good": ["유지할 점"]}`;

/** 한 단계씩 (서버 시간 제한 때문에): 프롬프트 작성 → 대화 한 턴씩 → 평가 */
export async function verifyRound(reelId: string) {
  const sb = admin()!;
  const { data } = await sb.from('ig_reels').select('result').eq('reel_id', reelId).maybeSingle();
  const result = (data?.result || {}) as Record<string, unknown>;
  const deep = result.deep as Deep | undefined;
  if (!deep) return { ok: false, error: '자세한 분석 없음' };
  const v: Verify = (result.verify as Verify) || { rounds: [], status: 'running' };
  const save = async () => {
    const { data: now } = await sb.from('ig_reels').select('result').eq('reel_id', reelId).maybeSingle();
    await sb.from('ig_reels').update({ result: { ...((now?.result as object) || result), verify: v } }).eq('reel_id', reelId);
  };
  const fail = async (e: string) => { v.error = e; await save(); return { ok: false, error: e }; };
  const prev = v.rounds.length ? v.rounds.reduce((a, b) => (b.score >= a.score ? b : a)) : undefined;

  if (!v.step) {
    if (prev && (prev.score >= PASS || v.rounds.length >= MAX_ROUNDS)) { v.status = 'done'; await save(); return { ok: true, done: true, verify: v }; }
    if (!v.facts) {
      const f = await claude(RESEARCH(deep, v.env || 'chat'), { max: 16000, search: 8 });
      if (!f.ok || !f.text.trim()) return fail('사실 확인 실패: ' + (f.ok ? '빈 답' : f.error));
      v.facts = f.text.trim();
      await save();
      return { ok: true, done: false, stage: 'research', verify: v };
    }
    const base = prev && v.best !== undefined ? v.rounds[v.best] : prev;
    const w = await claude(WRITE(deep, base, v.env, v.facts), { max: 16000 });
    const prompt = w.ok ? (w.text.match(/<prompt>([\s\S]*?)<\/prompt>/)?.[1] || '').trim() : '';
    if (!prompt) return fail(w.ok ? '프롬프트 형식 오류' : String(w.error));
    v.status = 'running'; v.error = undefined;
    v.step = { stage: 'talk', prompt, talk: [] };
    await save();
    return { ok: true, done: false, stage: 'write', verify: v };
  }

  const s = v.step;
  if (s.stage === 'talk') {
    const history: { role: 'user' | 'assistant'; content: string }[] = [{ role: 'user', content: s.prompt }];
    for (const m of s.talk) history.push({ role: m.who === 'ai' ? 'assistant' : 'user', content: m.text });
    const a = await claudeChat(history);
    if (!a) return fail('대화 실패');
    s.talk.push({ who: 'ai', text: a });
    const turns = s.talk.filter((m) => m.who === 'ai').length;
    if (turns >= 3) s.stage = 'judge';
    else {
      const u = await claude(USER_SIM(deep, s.talk), { model: 'claude-sonnet-5-5', max: 600 });
      if (u.ok && u.text.trim()) s.talk.push({ who: 'user', text: u.text.trim() });
      else s.stage = 'judge';
    }
    await save();
    return { ok: true, done: false, stage: 'talk', verify: v };
  }

  const j = await claude(JUDGE(deep, s.prompt, s.talk, v.env), { max: 12000 });
  const g = j.ok ? parse(j.text) : null;
  if (!g) return fail(j.ok ? '평가 형식 오류' : String(j.error));
  const round: Round = {
    n: v.rounds.length + 1, prompt: s.prompt, talk: s.talk,
    score: Math.max(0, Math.min(100, Number(g.score) || 0)),
    problems: (Array.isArray(g.problems) ? g.problems : []).map(String).slice(0, 10),
    good: (Array.isArray(g.good) ? g.good : []).map(String).slice(0, 6),
    at: new Date().toISOString(),
  };
  v.rounds.push(round);
  v.step = undefined;
  v.best = v.rounds.reduce((a, b) => (b.score >= v.rounds[a].score ? b.n - 1 : a), 0);
  v.status = round.score >= PASS || v.rounds.length >= MAX_ROUNDS ? 'done' : 'running';
  await save();
  return { ok: true, done: v.status === 'done', stage: 'judge', verify: v };
}

/** claude.ai 채팅처럼 여러 턴 대화 */
async function claudeChat(messages: { role: 'user' | 'assistant'; content: string }[]) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    // claude.ai 처럼 웹 검색 가능, [첨부한 사진: …] 은 실제 첨부로 취급
    body: JSON.stringify({
      model: 'claude-sonnet-5-5', max_tokens: 3000, messages,
      system: '사용자 메시지 안의 "[첨부한 사진: …]"은 사용자가 실제로 첨부한 이미지이고, 괄호 안 설명이 그 이미지에 보이는 내용이다. 이미지를 본 것처럼 그대로 진행해.',
      tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 3 }],
    }),
    cache: 'no-store',
  });
  const j = (await r.json().catch(() => null)) as { content?: { type: string; text?: string }[] } | null;
  return r.ok ? (j?.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('') : null;
}

export async function resetVerify(reelId: string, env?: 'chat' | 'code') {
  const sb = admin()!;
  const { data } = await sb.from('ig_reels').select('result').eq('reel_id', reelId).maybeSingle();
  const r = { ...((data?.result as Record<string, unknown>) || {}) };
  delete r.verify;
  if (env) r.verify = { env, rounds: [], status: 'running' };
  await sb.from('ig_reels').update({ result: r }).eq('reel_id', reelId);
}

/** 진행 중인 회차를 버리고 프롬프트부터 다시 (사실 확인은 유지) */
export async function redoStep(reelId: string) {
  const sb = admin()!;
  const { data } = await sb.from('ig_reels').select('result').eq('reel_id', reelId).maybeSingle();
  const r = { ...((data?.result as Record<string, unknown>) || {}) };
  const v = r.verify as Verify | undefined;
  if (v) { delete v.step; v.error = undefined; v.status = 'running'; }
  await sb.from('ig_reels').update({ result: r }).eq('reel_id', reelId);
}

/** 사람이 직접 고친 프롬프트로 바꿔 넣기 (진행 중 회차를 이 프롬프트로) */
export async function setPrompt(reelId: string, prompt: string) {
  const sb = admin()!;
  const { data } = await sb.from('ig_reels').select('result').eq('reel_id', reelId).maybeSingle();
  const r = { ...((data?.result as Record<string, unknown>) || {}) };
  const v = (r.verify as Verify) || { rounds: [], status: 'running' };
  v.step = { stage: 'talk', prompt, talk: [] };
  v.status = 'running'; v.error = undefined;
  r.verify = v;
  await sb.from('ig_reels').update({ result: r }).eq('reel_id', reelId);
}

/** 사람이 직접 돌려보고 매긴 점수 (평가 AI 기준 맞추기용) */
export async function setHuman(reelId: string, score: number, note: string) {
  const sb = admin()!;
  const { data } = await sb.from('ig_reels').select('result').eq('reel_id', reelId).maybeSingle();
  const r = { ...((data?.result as Record<string, unknown>) || {}) };
  const v = (r.verify as Verify) || { rounds: [], status: 'running' };
  v.human = { score, note, at: new Date().toISOString(), tested: (v.step?.prompt || '').slice(0, 80) };
  r.verify = v;
  await sb.from('ig_reels').update({ result: r }).eq('reel_id', reelId);
}
