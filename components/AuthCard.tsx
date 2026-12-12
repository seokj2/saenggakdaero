'use client';
import { SITE } from '@/lib/site';
import { useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { Wordmark } from '@/components/Wordmark';
import Link from 'next/link';

export function AuthCard({ mode }: { mode: 'login' | 'signup' }) {
  const next = useSearchParams().get('next') || '/';
  const [err, setErr] = useState('');
  const go = async (provider: 'kakao' | 'google') => {
    const sb = browserClient();
    if (!sb) { setErr('아직 로그인 설정이 안 돼 있어요.'); return; }
    const site = SITE;
    const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: `${site}/auth/callback?next=${encodeURIComponent(next)}` } });
    if (error) setErr('로그인을 시작하지 못했어요. 다시 시도해 주세요.');
  };
  return (
    <div className="loginpg">
      <section className="mod dt"><div className="b">
        <span className="lmark"><Wordmark height={32} /></span>
        <h1>{mode === 'login' ? '로그인' : '회원가입'}</h1>
        <div className="oauth">
          <button className="kakao" onClick={() => go('kakao')}>{mode === 'login' ? '카카오로 로그인' : '카카오로 가입하기'}</button>
          <button className="google" onClick={() => go('google')}>{mode === 'login' ? 'Google로 로그인' : 'Google로 가입하기'}</button>
        </div>
        {err && <p className="note err">{err}</p>}
        <p className="swap">{mode === 'login' ? <>계정이 없나요? <Link href="/signup">회원가입</Link></> : <>이미 계정이 있나요? <Link href="/login">로그인</Link></>}</p>
      </div></section>
    </div>
  );
}

