'use client';
import Link from 'next/link';
import { useRef } from 'react';
import type { Recipe } from '@/lib/seed';

const fmt = (n: number) => (n >= 10000 ? (n / 10000).toFixed(1).replace(/\.0$/, '') + '만' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + '천' : String(n));

export default function Thumb({ x, by, ddk, onOpen }: { x: Recipe; by?: string; ddk?: number; onOpen?: () => void }) {
  const v = useRef<HTMLVideoElement>(null);
  const m = x.medias[x.firstIsOriginal && x.medias.length > 1 ? 1 : 0];
  return (
    <Link
      className="th"
      href={'/r/' + x.id}
      onClick={(e) => { if (onOpen && window.matchMedia('(max-width: 600px)').matches) { e.preventDefault(); onOpen(); } }}
      onMouseEnter={() => v.current?.play().catch(() => {})}
      onMouseLeave={() => { const e = v.current; if (e) { e.pause(); if (e.poster) e.load(); else e.currentTime = 0.1; } }}
    >
      {m && (
        <span className="im">
          {m.video ? (
            <video ref={v} src={m.poster ? m.src : m.src + '#t=0.1'} poster={m.poster} muted loop playsInline preload="metadata" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={m.src} alt="" loading="lazy" />
          )}
        </span>
      )}
      {!m && <span className="im ph">{x.category}</span>}
      <b>{x.title}</b>
      {(by || !!ddk) && <span className="by">{by}{!!ddk && <span className="ddk">{by ? ' · ' : ''}{fmt(ddk)} 딸깍</span>}</span>}
    </Link>
  );
}
