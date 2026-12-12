'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useMe } from '@/lib/useMe';
import { Avatar } from './Avatar';
import { Mark } from './Mark';

function Search() {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || '');
  return (
    <form id="sf" onSubmit={(e) => { e.preventDefault(); router.push(q.trim() ? '/?q=' + encodeURIComponent(q.trim()) : '/'); }}>
      <label htmlFor="q" style={{ position: 'absolute', left: -9999 }}>검색</label>
      <input id="q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="레시피, 스킬, 사람을 검색하세요" />
      <button type="submit">검색</button>
    </form>
  );
}

function Me() {
  const me = useMe();
  if (me === undefined) return <span className="mebtn" aria-hidden><span className="av" style={{ ['--h' as string]: 210 }}>·</span></span>;
  if (!me) return <Link className="mebtn" href="/login"><span className="av" style={{ ['--h' as string]: 210 }}>나</span><span id="mename">로그인</span></Link>;
  const handle = me.isAdmin ? 'saenggakdaero' : me.handle;
  const name = me.isAdmin ? '딸깍연구소' : me.name || '내 프로필';
  return (
    <Link className="mebtn" href={handle ? '/u/' + handle : '/welcome'}>
      <Avatar k={handle || me.id} name={name} />
      <span id="mename">{name}</span>
    </Link>
  );
}

export default function Header() {
  return (
    <header className="pad">
      <div className="wrap hd">
        <Link className="logo" href="/"><Mark />딸깍연구소</Link>
        <Suspense fallback={<form id="sf" />}><Search /></Suspense>
        <Me />
      </div>
    </header>
  );
}
