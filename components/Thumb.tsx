'use client';
import Link from 'next/link';
import { useRef } from 'react';
import type { Recipe } from '@/lib/seed';

export default function Thumb({ x, by }: { x: Recipe; by?: string }) {
  const v = useRef<HTMLVideoElement>(null);
  const m = x.medias[x.firstIsOriginal && x.medias.length > 1 ? 1 : 0];
  return (
    <Link
      className="th"
      href={'/r/' + x.id}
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
          {m.video && <span className="vb">영상</span>}
        </span>
      )}
      <b>{x.title}{x.isNew && <> <span className="new">NEW</span></>}</b>
      {by && <span className="by">{by}</span>}
    </Link>
  );
}
