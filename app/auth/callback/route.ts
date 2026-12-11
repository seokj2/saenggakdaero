import { NextResponse } from 'next/server';
import { serverClient } from '@/lib/supabase';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const code = u.searchParams.get('code');
  const next = u.searchParams.get('next') || '/';
  const sb = await serverClient();
  if (code && sb) {
    await sb.auth.exchangeCodeForSession(code);
    const { data } = await sb.auth.getUser();
    if (data.user) {
      const { data: p } = await sb.from('profiles').select('id').eq('id', data.user.id).maybeSingle();
      if (!p) return NextResponse.redirect(new URL('/welcome?next=' + encodeURIComponent(next), u.origin));
    }
  }
  return NextResponse.redirect(new URL(next.startsWith('/') ? next : '/', u.origin));
}
