'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useMe } from '@/lib/useMe';
import { Avatar } from './Avatar';
import { Wordmark } from './Wordmark';

function Search() {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || '');
  return (
    <form id="sf" onSubmit={(e) => { e.preventDefault(); router.push(q.trim() ? '/?q=' + encodeURIComponent(q.trim()) : '/'); }}>
      <label htmlFor="q" style={{ position: 'absolute', left: -9999 }}>검색</label>
      <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} />
      <button type="submit" aria-label="검색" title="검색"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg></button>
    </form>
  );
}

function Me() {
  const me = useMe();
  if (me === undefined) return <span className="authbtns" aria-hidden />;
  if (!me) return (
    <div className="authbtns">
      <Link className="lgn" href="/login">로그인</Link>
      <Link className="sgn" href="/signup">회원가입</Link>
    </div>
  );
  const handle = me.handle;
  const name = me.name || '내 프로필';
  return (
    <div className="authbtns">
      <Link className="mkbtn" href="/studio"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" fill="none" strokeLinecap="round" /></svg><span>만들기</span></Link>
      <Link className="mebtn" href={handle ? '/u/' + handle : '/welcome'}>
        <Avatar k={handle || me.id} name={name} src={me.avatar} />
        <span id="mename">{name}</span>
      </Link>
    </div>
  );
}

export default function Header() {
  return (
    <header className="pad">
      <div className="wrap hd">
        <Link className="logo" href="/" aria-label="딸깍 TTALKKAK"><Wordmark height={28} /></Link>
        <Suspense fallback={<form id="sf" />}><Search /></Suspense>
        <Me />
      </div>
    </header>
  );
}
