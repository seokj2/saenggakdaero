'use client';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { CATS, SKILLS, findSkills, type Recipe } from '@/lib/seed';
import Thumb from './Thumb';
import { Avatar } from './Avatar';

export default function Feed({ list, names, ddk = {} }: { list: Recipe[]; names: Record<string, string>; ddk?: Record<string, number> }) {
  const [cat, setCat] = useState('전체');
  const q = (useSearchParams().get('q') || '').trim().toLowerCase();
  const shown = list.filter((x) => (cat === '전체' || x.category === cat) &&
    (!q || (x.title + x.category + x.prompt + (names[x.author] || '')).toLowerCase().includes(q)));
  const skills = q ? [...new Map([...SKILLS.filter((k) => (k.ko + ' ' + k.r).toLowerCase().includes(q)), ...findSkills(q, {})].map((k) => [k.id, k])).values()].slice(0, 4) : [];
  const people = q ? Object.entries(names).filter(([h, n]) => (n + h).toLowerCase().includes(q)).slice(0, 8) : [];
  return (
    <section className="mod" id="recipes">
      <div className="t"><h2>프롬프트 레시피</h2><Link href="/upload">+ 올리기</Link></div>
      <div className="b">
        <div className="cats">
          {CATS.map((c) => <button key={c} aria-pressed={c === cat} onClick={() => setCat(c)}>{c}</button>)}
        </div>
        {!!people.length && (
          <div className="uhits">
            {people.map(([h, n]) => <Link key={h} href={'/u/' + h}><Avatar k={h} name={n} /><span><b>{n}</b><small>@{h}</small></span></Link>)}
          </div>
        )}
        {!!skills.length && (
          <div className="uhits">
            {skills.map((k) => <Link key={k.id} href={'/skills/' + k.id}><span className="skic mono">스킬</span><span><b>{k.ko}</b><small>{k.r}</small></span></Link>)}
          </div>
        )}
        {shown.length ? (
          <div className="thumbs">{shown.map((x) => <Thumb key={x.id} x={x} by={names[x.author]} ddk={ddk[x.id]} />)}</div>
        ) : (
          <p className="empty">이 조건의 레시피는 아직 없어요.</p>
        )}
      </div>
    </section>
  );
}
