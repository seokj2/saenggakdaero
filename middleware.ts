import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const MAIN = 'https://ttalkkak.studio';
const OLD_HOSTS = ['saenggakdaero.vercel.app', 'saenggakdaero-milhouse3.vercel.app', 'ttalkkak.vercel.app', 'ttalkkak-milhouse3.vercel.app', 'www.ttalkkak.studio'];

export async function middleware(req: NextRequest) {
  // 예전 주소·www로 들어오면 대표 주소로 보내요. Claude 연결(/api, /.well-known)은 예전 주소 그대로 둬요.
  const host = req.headers.get('host') || '';
  const p = req.nextUrl.pathname;
  if (OLD_HOSTS.includes(host) && !p.startsWith('/api/') && !p.startsWith('/.well-known/')) {
    return NextResponse.redirect(new URL(p + req.nextUrl.search, MAIN), 308);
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
