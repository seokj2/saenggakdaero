// 예전 방식으로 사이트 주소에서 로그인 설정을 찾는 앱을 위해 Supabase 설정을 그대로 전달
export const dynamic = 'force-dynamic';
export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return new Response('not configured', { status: 404 });
  const r = await fetch(`${url}/.well-known/oauth-authorization-server/auth/v1`, { cache: 'no-store' });
  return new Response(await r.text(), { status: r.status, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } });
}
