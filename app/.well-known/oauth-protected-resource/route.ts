// Claude 같은 AI 앱이 "어디서 로그인하면 되는지" 알아내는 주소
export const dynamic = 'force-dynamic';
export function GET(req: Request) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  return Response.json(
    {
      resource: `${base}/api/mcp`,
      authorization_servers: [`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1`],
      bearer_methods_supported: ['header'],
      resource_name: '딸깍연구소',
    },
    { headers: { 'access-control-allow-origin': '*' } },
  );
}
