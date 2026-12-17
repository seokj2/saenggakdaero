'use client';
import { Mark } from './Mark';
import Link from 'next/link';
import { useState } from 'react';
import { findSkills, fmtStars, type Skill } from '@/lib/seed';
import Copy from './Copy';

export default function SkillFinder({ stars, skills }: { stars: Record<string, number>; skills: Skill[] }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState<Skill[] | null>(null);
  return (
    <section className="mod" id="skrec">
      <div className="t"><h2>어떤 스킬을 쓸까?</h2></div>
      <div className="b">
        <form id="skf" onSubmit={(e) => { e.preventDefault(); if (q.trim()) setRes(findSkills(q, stars, skills)); }}>
          <label htmlFor="skq" style={{ position: 'absolute', left: -9999 }}>하고 싶은 작업</label>
          <input id="skq" value={q} onChange={(e) => setQ(e.target.value)} maxLength={200} placeholder="하고 싶은 작업을 적어주세요" />
          <button type="submit" className="btn ddk"><Mark size={18} bare mono />딸깍</button>
        </form>
        <p className="note" style={{ margin: '6px 0 0' }}>예: 유튜브 대본, 발표자료, 로고, 디자인</p>
        {res && (
          <div id="skout">
            {res.length ? res.map((r) => {
              const c = r.cmd || `npx skills add ${r.r} --skill ${r.sk[0][0]}`;
              return (
                <div className="skp" key={r.id}>
                  <Link className="n" href={'/skills/' + r.id}>{r.sk[0][0]}</Link>
                  <div className="r">{r.r} · ★ {fmtStars(stars[r.r] ?? r.st)}{r.cat && ` · ${r.cat}`}</div>
                  <p>{r.ko}.</p>
                  <div className="cmd"><code className="mono">{c}</code><Copy text={c} /></div>
                </div>
              );
            }) : <p className="note" style={{ margin: 0 }}>딱 맞는 스킬을 못 찾았어요. 다른 말로 적어보세요.</p>}
          </div>
        )}
      </div>
    </section>
  );
}
