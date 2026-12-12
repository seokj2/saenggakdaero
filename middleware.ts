import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export async function middleware(req: NextRequest) {
  // Vercel이 자동으로 만든 팀 이름 주소로 들어오면 대표 주소로 보내요
  if (req.headers.get('host') === 'saenggakdaero-milhouse3.vercel.app') {
    const to = new URL(req.nextUrl.pathname + req.nextUrl.search, 'https://saenggakdaero.vercel.app');
    return NextResponse.redirect(to, 308);
  }
  let res = NextResponse.next({ request: req });
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return res;
  // 로그인 안 한 방문자는 세션 확인을 건너뛰어요 (매 클릭마다 Supabase 왕복을 줄임)
  if (!req.cookies.getAll().some((c) => c.name.startsWith('sb-'))) return res;
  const sb = createServerClient(url, key, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  await sb.auth.getUser();
  return res;
}

export const config = { matcher: ['/((?!_next/static|_next/image|media/|favicon.ico|icon|apple-icon|api/cron|api/track).*)'] };
