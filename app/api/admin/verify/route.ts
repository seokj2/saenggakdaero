// 관리자: 릴스별 따라 하기 프롬프트 자동 검증
import { NextResponse } from 'next/server';
import { isAdmin } from '@/lib/isadmin';
import { admin } from '@/lib/sbadmin';
import { redoStep, resetVerify, setHuman, setPrompt, verifyRound } from '@/lib/verify';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 403 });
  const { data } = await admin()!.from('ig_reels').select('reel_id, result, created_at').order('created_at', { ascending: false }).limit(60);
  const [{ data: logs }] = await Promise.all([admin()!.from('ig_dm_log').select('reel_id').not('reel_id', 'is', null)]);
  const sent = new Map<string, number>();
  for (const l of logs || []) sent.set(l.reel_id as string, (sent.get(l.reel_id as string) || 0) + 1);
  return NextResponse.json({ ok: true, rows: (data || []).map((r) => ({ id: r.reel_id, at: r.created_at, sent: sent.get(r.reel_id) || 0, summary: (r.result as { summary?: string })?.summary || '', deep: (r.result as { deep?: unknown })?.deep || null, verify: (r.result as { verify?: unknown })?.verify || null })) });
}

export async function POST(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 403 });
  const { id, reset, env, redo, prompt, human } = (await req.json().catch(() => ({}))) as { id?: string; reset?: boolean; env?: 'chat' | 'code'; redo?: boolean; prompt?: string; human?: { score: number; note?: string } };
  if (!id) return NextResponse.json({ ok: false }, { status: 400 });
  if (human && Number.isFinite(human.score)) { await setHuman(id, Math.max(0, Math.min(100, human.score)), String(human.note || '').slice(0, 500)); return NextResponse.json({ ok: true }); }
  if (typeof prompt === 'string' && prompt.trim().length > 50) { await setPrompt(id, prompt.slice(0, 40000)); return NextResponse.json({ ok: true }); }
  if (redo) { await redoStep(id); return NextResponse.json({ ok: true }); }
  if (reset) { await resetVerify(id, env === 'code' || env === 'chat' ? env : undefined); return NextResponse.json({ ok: true }); }
  return NextResponse.json(await verifyRound(id));
}
