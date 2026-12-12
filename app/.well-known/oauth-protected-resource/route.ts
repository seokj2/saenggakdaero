// Claude 같은 AI 앱이 "어디서 로그인하면 되는지" 알아내는 주소
export const dynamic = 'force-dynamic';
export function GET(req: Request) {
  const base = new URL(req.url).origin; // 요청 들어온 주소 그대로 (예전 주소로 연결한 사람도 계속 작동)
  return Response.json(
    {
      resource: `${base}/api/mcp`,
      authorization_servers: [`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1`],
      bearer_methods_supported: ['header'],
      resource_name: '딸깍',
    },
    { headers: { 'access-control-allow-origin': '*' } },
  );
}
