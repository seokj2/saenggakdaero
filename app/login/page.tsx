'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { Mark } from '@/components/Mark';

function Login() {
  const next = useSearchParams().get('next') || '/';
  const [err, setErr] = useState('');
  const go = async (provider: 'kakao' | 'google') => {
    const sb = browserClient();
    if (!sb) { setErr('아직 로그인 설정이 안 돼 있어요.'); return; }
    const site = process.env.NEXT_PUBLIC_SITE_URL || location.origin;
    const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: `${site}/auth/callback?next=${encodeURIComponent(next)}`, ...(provider === 'kakao' ? { scopes: 'profile_nickname profile_image' } : {}) } });
    if (error) setErr('로그인을 시작하지 못했어요. 다시 시도해 주세요.');
  };
  return (
    <div className="loginpg">
      <section className="mod dt"><div className="b">
        <span className="lmark"><Mark size={64} /></span>
        <h1>딸깍연구소 로그인</h1>
        <div className="oauth">
          <button className="kakao" onClick={() => go('kakao')}>카카오로 시작하기</button>
          <button className="google" onClick={() => go('google')}>Google로 시작하기</button>
        </div>
        {err && <p className="note err">{err}</p>}
      </div></section>
    </div>
  );
}
export default function Page() { return <Suspense><Login /></Suspense>; }
