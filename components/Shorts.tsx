'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import type { Recipe } from '@/lib/seed';

export const vidOf = (x: Recipe) => x.medias.find((m) => m.video);

export default function Shorts({ list, start, onClose }: { list: Recipe[]; start: number; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.scrollTo({ top: start * el.clientHeight });
    document.documentElement.style.overflow = 'hidden';
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target.querySelector('video');
      if (!v) return;
      if (e.isIntersecting) { v.currentTime = 0; v.play().catch(() => { v.muted = true; setMuted(true); v.play().catch(() => {}); }); }
      else v.pause();
    }), { root: el, threshold: 0.6 });
    el.querySelectorAll('.sh-it').forEach((n) => io.observe(n));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') history.back();
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); el.scrollBy({ top: (e.key === 'ArrowDown' ? 1 : -1) * el.clientHeight, behavior: 'smooth' }); }
    };
    window.addEventListener('keydown', onKey);
    history.pushState({ shorts: 1 }, '');
    const onPop = () => onClose();
    window.addEventListener('popstate', onPop);
    return () => {
      io.disconnect();
      document.documentElement.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('popstate', onPop);
    };
  }, [start, onClose]);

  const close = () => { if (history.state?.shorts) history.back(); else onClose(); };

  return (
    <div className="shorts" ref={box} role="dialog" aria-modal="true">
      <button className="sh-x" aria-label="뒤로" onClick={close}>
        <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden><path d="M15 5l-7 7 7 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
      </button>
      <div className="sh-nav">
        <button aria-label="이전" onClick={() => box.current?.scrollBy({ top: -box.current.clientHeight, behavior: 'smooth' })}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M6 15l6-6 6 6" stroke="currentColor" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        <button aria-label="다음" onClick={() => box.current?.scrollBy({ top: box.current.clientHeight, behavior: 'smooth' })}><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      </div>
      {list.map((x) => {
        const m = vidOf(x)!;
        return (
          <section className="sh-it" key={x.id}><div className="sh-fr">
            <video
              src={m.poster ? m.src : m.src + '#t=0.1'} poster={m.poster} loop playsInline muted={muted} preload="metadata"
              onClick={(e) => { const v = e.currentTarget; if (v.paused) v.play().catch(() => {}); else v.pause(); }}
            />
            {muted && <button className="sh-snd" onClick={() => setMuted(false)}>소리 켜기</button>}
            <div className="sh-cap">
              <b>{x.title}</b>
              <Link href={'/r/' + x.id + '#try'} className="sh-go">이 ㄸㄲ 해보기</Link>
            </div>
          </div></section>
        );
      })}
    </div>
  );
}
