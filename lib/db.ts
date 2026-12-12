import { serverClient } from './supabase';
import { CREATORS, OFFICIAL, SKILLS, type Creator, type Media, type Recipe } from './seed';

type Row = {
  id: string; author: string; kind: 'recipe' | 'skill'; title: string; prompt: string; category: string; ai: string[];
  needs_photo: boolean; first_is_original: boolean; skill_id: string | null; ref_link: string | null; medias: Media[]; fixes?: unknown;
  created_at: string; profiles?: { handle: string } | null;
};

const STORE = (process.env.NEXT_PUBLIC_SUPABASE_URL || '') + '/storage/v1/object/public/media/';
// 우리 저장소에 올라간 파일만 보여줌 (외부 이미지·추적 픽셀 차단)
export const okMedia = (m: unknown): m is Media =>
  !!m && typeof (m as Media).src === 'string' && !!STORE && (m as Media).src.startsWith(STORE) && !/["'<>\s]/.test((m as Media).src);

export function fromRow(r: Row): Recipe {
  return {
    id: r.id,
    title: r.title,
    category: r.kind === 'skill' ? '스킬 소개' : r.category,
    kind: r.kind,
    author: r.profiles?.handle || '',
    authorId: r.author,
    medias: (Array.isArray(r.medias) ? r.medias : []).filter(okMedia).slice(0, 6),
    prompt: r.prompt,
    ai: r.ai?.length ? r.ai : ['gpt'],
    needsPhoto: r.needs_photo,
    firstIsOriginal: r.first_is_original,
    skills: r.skill_id ? [r.skill_id] : [],
    refLink: r.ref_link || undefined,
    isNew: Date.now() - Date.parse(r.created_at) < 7 * 864e5,
    createdAt: Date.parse(r.created_at),
    official: false,
    fixes: (Array.isArray(r.fixes) ? r.fixes : [])
      .filter((f): f is [string, string] => Array.isArray(f) && typeof f[0] === 'string' && typeof f[1] === 'string')
      .slice(0, 12),
  };
}

const SELECT = '*, profiles(handle)';

export async function allRecipes(): Promise<Recipe[]> {
  const sb = await serverClient();
  let user: Recipe[] = [];
  if (sb) {
    const { data } = await sb.from('recipes').select(SELECT).order('created_at', { ascending: false }).limit(300);
    user = (data as Row[] | null)?.map(fromRow) || [];
  }
  return [...user, ...OFFICIAL];
}

export async function getRecipe(id: string): Promise<Recipe | null> {
  const off = OFFICIAL.find((r) => r.id === id);
  if (off) return off;
  const sb = await serverClient();
  if (!sb) return null;
  const { data } = await sb.from('recipes').select(SELECT).eq('id', id).maybeSingle();
  return data ? fromRow(data as Row) : null;
}

export type Profile = Creator & { official: boolean };

export async function getProfile(handle: string): Promise<Profile | null> {
  const sb = await serverClient();
  if (sb) {
    const { data } = await sb.from('profiles').select('id,handle,name,bio,skill,insta,avatar').eq('handle', handle).maybeSingle();
    if (data) return { ...(data as Creator), official: CREATORS.some((c) => c.handle === handle) };
  }
  const c = CREATORS.find((x) => x.handle === handle);
  return c ? { ...c, official: true } : null;
}

export async function profileMeta(handles: string[]) {
  const names: Record<string, string> = {};
  const avatars: Record<string, string> = {};
  CREATORS.forEach((c) => (names[c.handle] = c.name));
  const sb = await serverClient();
  if (sb && handles.length) {
    const { data } = await sb.from('profiles').select('handle,name,avatar').in('handle', [...new Set(handles)]);
    (data || []).forEach((p: { handle: string; name: string; avatar: string | null }) => {
      names[p.handle] = p.name || p.handle;
      if (p.avatar) avatars[p.handle] = p.avatar;
    });
  }
  return { names, avatars };
}

export async function profileNames(handles: string[]) {
  return (await profileMeta(handles)).names;
}

export async function counts() {
  const sb = await serverClient();
  const tries: Record<string, number> = {};
  const followers: Record<string, number> = {};
  if (sb) {
    const [t, f] = await Promise.all([
      sb.from('tries').select('recipe_id').limit(5000),
      sb.from('follows').select('target').limit(5000),
    ]);
    (t.data || []).forEach((r: { recipe_id: string }) => (tries[r.recipe_id] = (tries[r.recipe_id] || 0) + 1));
    (f.data || []).forEach((r: { target: string }) => (followers[r.target] = (followers[r.target] || 0) + 1));
  }
  return { tries, followers };
}

// 별 수: DB 값이 있으면 그걸, 없으면 처음 넣어둔 값. 급상승은 하루 전과 비교.
export async function starData() {
  const stars: Record<string, number> = {};
  const growth: Record<string, number> = {};
  SKILLS.forEach((s) => (stars[s.r] = s.st));
  let updated: string | null = null;
  const sb = await serverClient();
  if (sb) {
    const { data } = await sb.from('skill_stars').select('repo,stars,updated_at');
    (data || []).forEach((r: { repo: string; stars: number; updated_at: string }) => {
      stars[r.repo] = r.stars;
      if (!updated || r.updated_at > updated) updated = r.updated_at;
    });
    const since = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
    const { data: daily } = await sb.from('skill_stars_daily').select('repo,day,stars').gte('day', since).order('day');
    const first: Record<string, number> = {};
    (daily || []).forEach((r: { repo: string; stars: number }) => {
      if (first[r.repo] === undefined) first[r.repo] = r.stars;
    });
    Object.keys(first).forEach((k) => {
      if (first[k] > 0 && stars[k] !== undefined) growth[k] = Math.round(((stars[k] - first[k]) / first[k]) * 1000) / 10;
    });
  }
  return { stars, growth, updated: updated as string | null };
}

export async function settings() {
  const sb = await serverClient();
  const out: { logos: Record<string, string>; refs: Record<string, string> } = { logos: {}, refs: {} };
  if (sb) {
    const { data } = await sb.from('site_settings').select('key,value');
    (data || []).forEach((r: { key: string; value: Record<string, string> }) => {
      if (r.key === 'logos' || r.key === 'refs') out[r.key] = r.value || {};
    });
  }
  return out;
}
