// 검증 중인 프롬프트를 글자 그대로 (클립보드 없이 Claude Code가 받아가게). code = 릴스 번호 끝 6자리
import { admin } from '@/lib/sbadmin';

export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^\d{6}$/.test(code)) return new Response('없음', { status: 404 });
  const { data } = await admin()!.from('ig_reels').select('reel_id, result').like('reel_id', '%' + code).limit(1);
  const v = (data?.[0]?.result as { verify?: { step?: { prompt: string }; rounds?: { prompt: string; score: number }[] } } | undefined)?.verify;
  const best = v?.rounds?.length ? v.rounds.reduce((a, b) => (b.score >= a.score ? b : a)) : null;
  const p = v?.step?.prompt || best?.prompt;
  if (!p) return new Response('없음', { status: 404 });
  return new Response(p, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });
}
