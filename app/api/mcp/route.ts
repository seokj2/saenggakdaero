// 딸깍연구소 Claude 연결 (MCP, Streamable HTTP, 상태 없이 JSON 응답)
// Claude가 크리에이터 대신 레시피를 찾고, 올리고, 고치고, 숫자를 볼 수 있어요.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { OFFICIAL } from '@/lib/seed';

export const dynamic = 'force-dynamic';

const SUPA = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26'];
const CATS = ['사진', '영상', '자동화'];
const AIS = ['gpt', 'claude', 'gemini', 'higgsfield'];

const site = (req: Request) => process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;

type Ctx = { sb: SupabaseClient; uid: string; handle: string; base: string };
type Args = Record<string, unknown>;

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const fixesOf = (v: unknown) =>
  (Array.isArray(v) ? v : [])
    .map((f) => (f && typeof f === 'object' ? [str((f as Args).when, 60), str((f as Args).prompt, 600)] : null))
    .filter((f): f is [string, string] => !!f && !!f[0] && !!f[1])
    .slice(0, 12);

const TOOLS = [
  {
    name: 'search_recipes',
    description: '딸깍연구소에서 프롬프트 레시피를 찾아요. 검색어는 한국어로.',
    inputSchema: { type: 'object', properties: { query: { type: 'string', description: '찾을 말 (예: GTA 사진, 3D 쇼츠)' } }, required: ['query'] },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'get_recipe',
    description: '레시피 하나의 제목, 프롬프트, 수정 프롬프트 표, 주소를 가져와요.',
    inputSchema: { type: 'object', properties: { id: { type: 'string', description: '레시피 id (주소 /r/ 뒤의 값)' } }, required: ['id'] },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'create_recipe',
    description:
      '내 계정으로 새 프롬프트 레시피를 올려요. 올리기 전에 제목과 프롬프트를 사용자에게 한 번 보여주고 확인받으세요. 결과 사진·영상은 응답의 upload_url에서 사용자가 직접 올려요.',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string', description: '60자 이하 제목' },
        prompt: { type: 'string', description: '그대로 복사해 쓰는 프롬프트 원문, 4000자 이하' },
        category: { type: 'string', enum: CATS },
        ai: { type: 'array', items: { type: 'string', enum: AIS }, description: '돌려본 AI' },
        needs_photo: { type: 'boolean', description: '내 사진을 첨부해야 하는 레시피면 true' },
        fixes: {
          type: 'array',
          description: '결과가 이상할 때 이어서 보낼 수정 프롬프트 (이럴 때 → 이렇게 보내세요)',
          items: { type: 'object', properties: { when: { type: 'string' }, prompt: { type: 'string' } }, required: ['when', 'prompt'] },
        },
        ref_link: { type: 'string', description: '선택. 크리에이터 본인의 도구 추천(제휴) 링크, https://로 시작' },
      },
      required: ['title', 'prompt', 'category'],
    },
  },
  {
    name: 'update_recipe',
    description: '내가 올린 레시피를 고쳐요. 바꿀 항목만 넣으세요.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string' },
        title: { type: 'string' },
        prompt: { type: 'string' },
        category: { type: 'string', enum: CATS },
        ai: { type: 'array', items: { type: 'string', enum: AIS } },
        needs_photo: { type: 'boolean' },
        fixes: { type: 'array', items: { type: 'object', properties: { when: { type: 'string' }, prompt: { type: 'string' } }, required: ['when', 'prompt'] } },
        ref_link: { type: 'string' },
      },
      required: ['id'],
    },
  },
  {
    name: 'get_upload_link',
    description: '내 레시피에 결과 사진·영상을 올리는 링크를 줘요. 사용자에게 이 링크를 열어 파일을 올리라고 안내하세요.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] },
    annotations: { readOnlyHint: true },
  },
  {
    name: 'my_recipes',
    description: '내가 올린 레시피 목록과 본 사람, 프롬프트 연 사람, 따라 한 결과 수를 보여줘요.',
    inputSchema: { type: 'object', properties: {} },
    annotations: { readOnlyHint: true },
  },
];

const text = (o: unknown) => ({ content: [{ type: 'text', text: typeof o === 'string' ? o : JSON.stringify(o, null, 2) }] });
const fail = (m: string) => ({ content: [{ type: 'text', text: m }], isError: true });

async function call(name: string, a: Args, c: Ctx) {
  const url = (id: string) => `${c.base}/r/${id}`;
  if (name === 'search_recipes') {
    const q = str(a.query, 60).toLowerCase();
    if (!q) return fail('검색어를 넣어주세요.');
    const { data } = await c.sb.from('recipes').select('id,title,category,profiles(handle)').ilike('title', `%${q.replace(/[%_]/g, '')}%`).limit(10);
    const user = (data || []).map((r: Args) => ({ id: r.id, title: r.title, category: r.category, url: url(String(r.id)) }));
    const off = OFFICIAL.filter((r) => (r.title + r.category + r.prompt).toLowerCase().includes(q)).slice(0, 10)
      .map((r) => ({ id: r.id, title: r.title, category: r.category, url: url(r.id), official: true }));
    return text([...off, ...user].slice(0, 15));
  }
  if (name === 'get_recipe') {
    const id = str(a.id, 40);
    const off = OFFICIAL.find((r) => r.id === id);
    if (off) {
      return text({ id, title: off.title, url: url(id), prompt: off.prompt || undefined, base: off.base || undefined,
        fill: off.fill?.map((f) => ({ key: f[0], label: f[1], example: f[2] })), steps: off.steps?.map((s) => ({ title: s[0], prompt: s[1] })),
        note: '빈칸 {key} 는 fill 의 example 처럼 내 상황으로 바꿔서 쓰세요.' });
    }
    const { data } = await c.sb.from('recipes').select('id,title,prompt,category,ai,needs_photo,fixes,ref_link').eq('id', id).maybeSingle();
    if (!data) return fail('그 레시피를 찾지 못했어요.');
    return text({ ...data, url: url(id) });
  }
  if (name === 'create_recipe') {
    const title = str(a.title, 60), prompt = str(a.prompt, 4000), category = str(a.category, 10);
    if (!title || !prompt) return fail('제목과 프롬프트가 필요해요.');
    if (!CATS.includes(category)) return fail('분류는 사진, 영상, 자동화 중 하나예요.');
    const ref = str(a.ref_link, 300);
    if (ref && !/^https:\/\/\S+$/.test(ref)) return fail('추천 링크는 https:// 로 시작해야 해요.');
    const ai = (Array.isArray(a.ai) ? a.ai : []).filter((x): x is string => typeof x === 'string' && AIS.includes(x));
    const { data, error } = await c.sb.from('recipes').insert({
      author: c.uid, kind: 'recipe', title, prompt, category, ai: ai.length ? ai : ['gpt'],
      needs_photo: a.needs_photo === true, fixes: fixesOf(a.fixes), ref_link: ref || null, medias: [],
    }).select('id').single();
    if (error || !data) return fail('올리지 못했어요: ' + (error?.message || ''));
    return text({
      id: data.id, url: url(data.id), upload_url: `${c.base}/r/${data.id}/media`,
      next: '결과 사진·영상은 upload_url 에서 올려야 피드에 썸네일이 떠요. 사용자에게 링크를 안내하세요.',
      note: ref ? '추천 링크가 들어 있어 결과물을 올리기 전까지 추천 링크 버튼은 보이지 않아요.' : undefined,
    });
  }
  if (name === 'update_recipe') {
    const id = str(a.id, 40);
    const patch: Args = {};
    if (a.title !== undefined) patch.title = str(a.title, 60);
    if (a.prompt !== undefined) patch.prompt = str(a.prompt, 4000);
    if (a.category !== undefined) { if (!CATS.includes(String(a.category))) return fail('분류는 사진, 영상, 자동화 중 하나예요.'); patch.category = a.category; }
    if (a.ai !== undefined) patch.ai = (Array.isArray(a.ai) ? a.ai : []).filter((x) => typeof x === 'string' && AIS.includes(x));
    if (a.needs_photo !== undefined) patch.needs_photo = a.needs_photo === true;
    if (a.fixes !== undefined) patch.fixes = fixesOf(a.fixes);
    if (a.ref_link !== undefined) { const r = str(a.ref_link, 300); if (r && !/^https:\/\/\S+$/.test(r)) return fail('추천 링크는 https:// 로 시작해야 해요.'); patch.ref_link = r || null; }
    if (!Object.keys(patch).length) return fail('바꿀 항목이 없어요.');
    const { data, error } = await c.sb.from('recipes').update(patch).eq('id', id).eq('author', c.uid).select('id');
    if (error) return fail('고치지 못했어요: ' + error.message);
    if (!data?.length) return fail('내가 올린 레시피만 고칠 수 있어요.');
    return text({ id, url: url(id), updated: Object.keys(patch) });
  }
  if (name === 'get_upload_link') {
    const id = str(a.id, 40);
    const { data } = await c.sb.from('recipes').select('id').eq('id', id).eq('author', c.uid).maybeSingle();
    if (!data) return fail('내가 올린 레시피만 결과물을 올릴 수 있어요.');
    return text({ upload_url: `${c.base}/r/${id}/media` });
  }
  if (name === 'my_recipes') {
    const { data } = await c.sb.from('recipes').select('id,title,created_at').eq('author', c.uid).order('created_at', { ascending: false }).limit(50);
    const ids = (data || []).map((r: Args) => String(r.id));
    const ev: Record<string, { view: number; open: number }> = {};
    const tr: Record<string, number> = {};
    if (ids.length) {
      const [e, t] = await Promise.all([
        c.sb.from('recipe_events').select('recipe_id,kind').in('recipe_id', ids).limit(10000),
        c.sb.from('tries').select('recipe_id').in('recipe_id', ids).limit(10000),
      ]);
      (e.data || []).forEach((r: { recipe_id: string; kind: 'view' | 'open' }) => { (ev[r.recipe_id] ||= { view: 0, open: 0 })[r.kind]++; });
      (t.data || []).forEach((r: { recipe_id: string }) => { tr[r.recipe_id] = (tr[r.recipe_id] || 0) + 1; });
    }
    return text({ handle: c.handle, recipes: (data || []).map((r: Args) => ({ id: r.id, title: r.title, url: url(String(r.id)),
      viewed: ev[String(r.id)]?.view || 0, opened: ev[String(r.id)]?.open || 0, tries: tr[String(r.id)] || 0 })) });
  }
  return fail('모르는 기능이에요: ' + name);
}

function unauthorized(req: Request) {
  return new Response(JSON.stringify({ error: 'unauthorized' }), {
    status: 401,
    headers: { 'content-type': 'application/json', 'WWW-Authenticate': `Bearer resource_metadata="${site(req)}/.well-known/oauth-protected-resource"` },
  });
}

async function auth(req: Request): Promise<Ctx | null> {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token || !SUPA || !ANON) return null;
  const sb = createClient(SUPA, ANON, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data } = await sb.auth.getUser(token);
  if (!data.user) return null;
  const { data: p } = await sb.from('profiles').select('handle').eq('id', data.user.id).maybeSingle();
  return { sb, uid: data.user.id, handle: p?.handle || '', base: site(req) };
}

type Rpc = { jsonrpc: '2.0'; id?: string | number | null; method: string; params?: Args };

export async function POST(req: Request) {
  const ctx = await auth(req);
  if (!ctx) return unauthorized(req);
  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, { status: 400 });
  const msgs: Rpc[] = Array.isArray(body) ? body : [body];
  const out: unknown[] = [];
  for (const m of msgs) {
    if (m.id === undefined || m.id === null) continue; // 알림은 답하지 않음
    const reply = (result: unknown) => out.push({ jsonrpc: '2.0', id: m.id, result });
    const err = (code: number, message: string) => out.push({ jsonrpc: '2.0', id: m.id, error: { code, message } });
    if (m.method === 'initialize') {
      const want = String(m.params?.protocolVersion || '');
      reply({
        protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'saenggakdaero', title: '딸깍연구소', version: '0.1.0' },
        instructions: '딸깍연구소는 AI 결과물과 프롬프트를 나누는 한국어 사이트예요. 레시피를 올리기 전에는 제목과 프롬프트를 사용자에게 보여주고 확인받으세요. 결과 사진·영상은 upload_url 에서 사용자가 직접 올려요.',
      });
    } else if (m.method === 'ping') reply({});
    else if (m.method === 'tools/list') reply({ tools: TOOLS });
    else if (m.method === 'tools/call') {
      const name = String(m.params?.name || '');
      if (!ctx.handle && name !== 'search_recipes' && name !== 'get_recipe')
        reply(fail(`딸깍연구소에서 아이디를 먼저 정해 주세요: ${ctx.base}/welcome`));
      else {
        try { reply(await call(name, (m.params?.arguments as Args) || {}, ctx)); }
        catch { reply(fail('처리하지 못했어요. 잠시 뒤 다시 시도해 주세요.')); }
      }
    } else err(-32601, 'Method not found');
  }
  if (!out.length) return new Response(null, { status: 202 });
  return Response.json(Array.isArray(body) ? out : out[0]);
}

export async function GET() {
  return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });
}

export async function DELETE() {
  return new Response(null, { status: 405 });
}
