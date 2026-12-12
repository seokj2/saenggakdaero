'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import type { HotItem } from '@/lib/db';

// 지금 뜨는 Prompt·스킬을 한 줄씩 돌려 보여줘요. 데이터가 없으면 아예 안 보여요.
export default function HotBar({ items }: { items: HotItem[] }) {
  const [i, setI] = useState(0);
  const [stop, setStop] = useState(false);
  useEffect(() => {
    if (items.length < 2 || stop) return;
    if (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setI((v) => (v + 1) % items.length), 3000);
    return () => clearInterval(t);
  }, [items.length, stop]);
  if (!items.length) return null;
  const x = items[i];
  return (
    <section className="hotbar" onMouseEnter={() => setStop(true)} onMouseLeave={() => setStop(false)}>
      <span className="hl"><i />지금 뜨는</span>
      <Link key={i} className="hi" href={x.href}>
        <span className="hn mono">{i + 1}</span>
        <span className={'hk ' + x.kind}>{x.kind === 'recipe' ? 'Prompt' : '스킬'}</span>
        <span className="ht">{x.title}</span>
        <span className="hm">{x.metric}</span>
      </Link>
      {items.length > 1 && (
        <span className="hnav">
          <button aria-label="이전" onClick={() => setI((v) => (v - 1 + items.length) % items.length)}>‹</button>
          <button aria-label="다음" onClick={() => setI((v) => (v + 1) % items.length)}>›</button>
        </span>
      )}
    </section>
  );
}
