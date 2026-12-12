'use client';
import { useEffect } from 'react';

export default function TryScroll() {
  useEffect(() => {
    if (location.hash !== '#try') return;
    const go = () => document.getElementById('try')?.scrollIntoView({ block: 'start' });
    let stop = false;
    const off = () => { stop = true; };
    window.addEventListener('touchstart', off, { once: true });
    window.addEventListener('wheel', off, { once: true });
    const ro = new ResizeObserver(() => { if (!stop) go(); });
    ro.observe(document.body);
    go();
    const t = setTimeout(() => ro.disconnect(), 4000);
    return () => { ro.disconnect(); clearTimeout(t); window.removeEventListener('touchstart', off); window.removeEventListener('wheel', off); };
  }, []);
  return null;
}
