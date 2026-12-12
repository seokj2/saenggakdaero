'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { useMe } from '@/lib/useMe';
import { Avatar } from '@/components/Avatar';
import type { Media } from '@/lib/seed';

type Item = { id: string; title: string; thumb?: Media; created: number | null; official: boolean };
type Ev = { recipe_id: string; kind: 'view' | 'open'; source: string; created_at: string };
type Cm = { recipe_id: string; body: string; created_at: string; profiles: { handle: string; name: string } | null };
type At = { recipe_id: string; created_at: string };
type Data = { items: Item[]; ev: Ev[]; cm: Cm[]; tr: At[]; fol: { created_at: string }[] };
type Tab = 'home' | 'content' | 'analytics';

const DAY = 864e5;
const fmt = (n: number) => n.toLocaleString('ko-KR');
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 1000) / 10 + '%' : '-');
const dkey = (t: number) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const short = (t: number) => { const d = new Date(t); return d.getMonth() + 1 + '.' + d.getDate(); };
const ts = (s: string) => Date.parse(s);

async function paged<T>(q: (a: number, b: number) => PromiseLike<{ data: T[] | null }>) {
  const out: T[] = [];
  for (let i = 0; i < 40; i++) {
    const { data } = await q(i * 1000, i * 1000 + 999);
    if (data) out.push(...data);
    if (!data || data.length < 1000) break;
  }
  return out;
}

async function load(uid: string, handle: string, admin: boolean): Promise<Data> {
  const sb = browserClient()!;
  const { data: rows } = await sb.from('recipes').select('id,title,medias,created_at').eq('author', uid).order('created_at', { ascending: false }).limit(500);
  const items: Item[] = (rows || []).map((r) => ({ id: r.id, title: r.title, thumb: (r.medias as Media[])?.[0], created: ts(r.created_at), official: false }));
  if (admin) {
    const { OFFICIAL } = await import('@/lib/seed');
    items.push(...OFFICIAL.map((r) => ({ id: r.id, title: r.title, thumb: r.medias[0], created: null, official: true })));
  }
  const ids = items.map((x) => x.id);
  if (!ids.length) return { items, ev: [], cm: [], tr: [], fol: [] };
  const [ev, cm, tr, fol] = await Promise.all([
    paged<Ev>((a, b) => sb.from('recipe_events').select('recipe_id,kind,source,created_at').in('recipe_id', ids).range(a, b)),
    paged<Cm>((a, b) => sb.from('comments').select('recipe_id,body,created_at,profiles(handle,name)').in('recipe_id', ids).order('created_at', { ascending: false }).range(a, b) as unknown as PromiseLike<{ data: Cm[] | null }>),
    paged<At>((a, b) => sb.from('tries').select('recipe_id,created_at').in('recipe_id', ids).range(a, b)),
    handle ? paged<{ created_at: string }>((a, b) => sb.from('follows').select('created_at').eq('target', handle).range(a, b)) : Promise.resolve([]),
  ]);
  return { items, ev, cm, tr, fol };
}

function srcName(s: string) {
  const h = s.toLowerCase();
  if (!h) return '직접 방문·검색';
  if (h.includes('instagram')) return '인스타그램';
  if (h.includes('youtube') || h === 'youtu.be') return '유튜브';
  if (h.includes('claude') || h === 'mcp') return 'Claude';
  if (h.includes('saenggakdaero') || h.includes('ttalkkak')) return '딸깍 안에서';
  if (h.includes('kakao')) return '카카오';
  if (h.includes('google')) return '구글';
  if (h.includes('naver')) return '네이버';
  return h.replace(/^www\./, '');
}

function Thumb({ m }: { m?: Media }) {
  if (!m) return <span className="sth" />;
  if (m.video && !m.poster) return <video className="sth" src={m.src} muted preload="metadata" />;
  return <img className="sth" src={m.video ? m.poster : m.src} alt="" loading="lazy" />;
}

function Line({ days, a, b }: { days: number[]; a: number[]; b: number[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = 240, L = 40, R = 12, T = 12, B = 26;
  const top = Math.max(4, ...a, ...b);
  const step = 10 ** Math.floor(Math.log10(top));
  const max = Math.ceil(top / step) * step;
  const x = (i: number) => L + (i * (w - L - R)) / Math.max(1, days.length - 1);
  const y = (v: number) => T + (1 - v / max) * (H - T - B);
  const path = (s: number[]) => s.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join('');
  const ticks = [0, max / 2, max];
  const lab = days.length > 1 ? [0, Math.floor((days.length - 1) / 2), days.length - 1] : [0];
  return (
    <div className="chart" ref={box}>
      <svg viewBox={`0 0 ${w} ${H}`} role="img" aria-label="날짜별 조회수와 딸깍">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={w - R} y1={y(t)} y2={y(t)} stroke="var(--bd)" />
            <text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--mute)">{fmt(Math.round(t))}</text>
          </g>
        ))}
        {lab.map((i) => <text key={i} x={x(i)} y={H - 6} textAnchor={i === 0 ? 'start' : i === days.length - 1 ? 'end' : 'middle'} fontSize="12" fill="var(--mute)">{short(days[i])}</text>)}
        <path d={path(a)} fill="none" stroke="var(--mute)" strokeWidth="2" />
        <path d={path(b)} fill="none" stroke="var(--key)" strokeWidth="3" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function Bars({ rows }: { rows: [string, number][] }) {
  const top = Math.max(1, ...rows.map((r) => r[1]));
  return (
    <div className="bars">
      {rows.map(([k, v]) => (
        <div key={k}><span>{k}</span><em>{fmt(v)}</em><u><s style={{ width: (v / top) * 100 + '%' }} /></u></div>
      ))}
    </div>
  );
}

const Icon = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const I = {
  home: 'M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z',
  content: 'M3 6h18v12H3zM10 9.5v5l4-2.5z',
  analytics: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  up: 'M12 19V5M5 12l7-7 7 7',
  me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
  plug: 'M9 7V3M15 7V3M6 7h12v4a6 6 0 0 1-12 0zM12 17v4',
  admin: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
  out: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
};

export default function Studio() {
  const me = useMe();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('home');
  const [span, setSpan] = useState(28);
  const [d, setD] = useState<Data | null>(null);
  const [sort, setSort] = useState<'created' | 'v' | 'o' | 'c'>('created');

  useEffect(() => {
    const read = () => { const h = location.hash.slice(1); setTab(h === 'content' || h === 'analytics' ? h : 'home'); };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, []);
  useEffect(() => {
    if (me === null) router.replace('/login?next=/studio');
    else if (me && !me.handle) router.replace('/welcome?next=/studio');
    else if (me) load(me.id, me.handle, me.isAdmin).then(setD).catch(() => setD({ items: [], ev: [], cm: [], tr: [], fol: [] }));
  }, [me, router]);

  const now = useMemo(() => Date.now(), []);
  const per = useMemo(() => {
    const m = new Map<string, { v: number; o: number; c: number; t: number }>();
    d?.items.forEach((x) => m.set(x.id, { v: 0, o: 0, c: 0, t: 0 }));
    d?.ev.forEach((e) => { const r = m.get(e.recipe_id); if (r) r[e.kind === 'view' ? 'v' : 'o']++; });
    d?.cm.forEach((e) => { const r = m.get(e.recipe_id); if (r) r.c++; });
    d?.tr.forEach((e) => { const r = m.get(e.recipe_id); if (r) r.t++; });
    return m;
  }, [d]);

  const win = (days: number, off = 0) => {
    const from = now - (days + off) * DAY, to = now - off * DAY;
    const inW = (s: string) => { const t = ts(s); return t > from && t <= to; };
    const ev = d?.ev.filter((e) => inW(e.created_at)) || [];
    return {
      v: ev.filter((e) => e.kind === 'view').length,
      o: ev.filter((e) => e.kind === 'open').length,
      c: d?.cm.filter((e) => inW(e.created_at)).length || 0,
      t: d?.tr.filter((e) => inW(e.created_at)).length || 0,
      f: d?.fol.filter((e) => inW(e.created_at)).length || 0,
      ev,
    };
  };

  if (!me || !d) return <main className="studio"><nav className="snav" /><div className="smain"><div className="skel"><i /><i /><i /></div></div></main>;

  const cur = win(span), prev = win(span, span);
  const delta = (a: number, b: number) => {
    const n = a - b;
    return <i className={n > 0 ? 'up' : ''}>{n === 0 ? '변화 없음' : (n > 0 ? '▲ ' : '▼ ') + fmt(Math.abs(n))}</i>;
  };

  const days: number[] = [];
  for (let i = span - 1; i >= 0; i--) days.push(now - i * DAY);
  const idx = new Map(days.map((t, i) => [dkey(t), i]));
  const sv = days.map(() => 0), so = days.map(() => 0);
  cur.ev.forEach((e) => { const i = idx.get(dkey(ts(e.created_at))); if (i !== undefined) (e.kind === 'view' ? sv : so)[i]++; });

  const srcs = new Map<string, number>();
  cur.ev.forEach((e) => srcs.set(srcName(e.source), (srcs.get(srcName(e.source)) || 0) + 1));
  const srcRows = [...srcs].sort((a, b) => b[1] - a[1]).slice(0, 8);

  const byId = new Map(d.items.map((x) => [x.id, x]));
  const winPer = new Map<string, { v: number; o: number }>();
  cur.ev.forEach((e) => { const r = winPer.get(e.recipe_id) || { v: 0, o: 0 }; r[e.kind === 'view' ? 'v' : 'o']++; winPer.set(e.recipe_id, r); });
  const topRows = [...winPer].sort((a, b) => b[1].o - a[1].o || b[1].v - a[1].v).slice(0, 8);

  const mine = d.items.filter((x) => !x.official);
  const latest = mine[0];
  const lp = latest && per.get(latest.id);
  const tot = { v: 0, o: 0 };
  per.forEach((r) => { tot.v += r.v; tot.o += r.o; });

  const list = [...d.items].sort((a, b) => {
    if (sort === 'created') return (b.created || 0) - (a.created || 0);
    const pa = per.get(a.id)!, pb = per.get(b.id)!;
    return pb[sort] - pa[sort];
  });

  const Seg = (
    <div className="seg" role="group" aria-label="기간">
      {[7, 28, 90].map((n) => <button key={n} aria-pressed={span === n} onClick={() => setSpan(n)}>{n}일</button>)}
    </div>
  );
  const Kpis = (
    <div className="kpis">
      <div className="kpi"><small>조회수</small><b>{fmt(cur.v)}</b>{delta(cur.v, prev.v)}</div>
      <div className="kpi"><small>딸깍</small><b>{fmt(cur.o)}</b>{delta(cur.o, prev.o)}</div>
      <div className="kpi"><small>딸깍률</small><b>{pct(cur.o, cur.v)}</b></div>
      <div className="kpi"><small>팔로워</small><b>{fmt(d.fol.length)}</b>{delta(cur.f, prev.f)}</div>
      <div className="kpi"><small>댓글</small><b>{fmt(cur.c)}</b>{delta(cur.c, prev.c)}</div>
      <div className="kpi"><small>따라 해봄</small><b>{fmt(cur.t)}</b>{delta(cur.t, prev.t)}</div>
    </div>
  );
  const nav = (t: Tab, label: string, icon: string) => (
    <a href={t === 'home' ? '#' : '#' + t} className={tab === t ? 'on' : ''} onClick={(e) => { e.preventDefault(); history.replaceState(null, '', t === 'home' ? '/studio' : '#' + t); setTab(t); }}><Icon d={icon} />{label}</a>
  );

  return (
    <main className="studio">
      <nav className="snav" aria-label="스튜디오">
        <div className="me"><Avatar k={me.handle} name={me.name} src={me.avatar} big /><b>{me.name}</b><small>@{me.handle}</small></div>
        {nav('home', '대시보드', I.home)}
        {nav('content', '콘텐츠', I.content)}
        {nav('analytics', '분석', I.analytics)}
        <hr />
        <Link href="/upload"><Icon d={I.up} />Prompt 올리기</Link>
        <Link href={'/u/' + me.handle}><Icon d={I.me} />내 페이지</Link>
        <Link href="/connect"><Icon d={I.plug} />Claude 연결</Link>
        {me.isAdmin && <Link href="/admin"><Icon d={I.admin} />관리</Link>}
        <Link href="/logout"><Icon d={I.out} />로그아웃</Link>
      </nav>

      <div className="smain">
        {tab === 'home' && (
          <>
            <div className="shead"><h1>채널 대시보드</h1><Link className="btn" href="/upload">+ 올리기</Link></div>
            {Kpis}
            <div className="sgrid">
              <div>
                <section className="card">
                  <h2>최근 {span}일</h2>
                  <div className="legend"><span><i style={{ background: 'var(--mute)' }} />조회수</span><span><i style={{ background: 'var(--key)' }} />딸깍</span><span style={{ marginLeft: 'auto' }}>{Seg}</span></div>
                  <Line days={days} a={sv} b={so} />
                </section>
                <section className="card">
                  <h2>최근 댓글</h2>
                  {d.cm.length ? (
                    <div className="bars">
                      {d.cm.slice(0, 5).map((c, k) => (
                        <div key={k}><span><b>{c.profiles?.name || '알 수 없음'}</b> · {byId.get(c.recipe_id)?.title}</span><em>{short(ts(c.created_at))}</em><span style={{ gridColumn: '1/-1', whiteSpace: 'normal' }}>{c.body}</span></div>
                      ))}
                    </div>
                  ) : <p className="note">0개</p>}
                </section>
              </div>
              <div>
                {latest && lp && (
                  <section className="card">
                    <h2>최신 Prompt 실적</h2>
                    <div className="latest">
                      <Thumb m={latest.thumb} />
                      <div><Link href={'/r/' + latest.id}><b>{latest.title}</b></Link></div>
                    </div>
                    <div className="latest" style={{ display: 'block' }}>
                      <dl><dt>조회수</dt><dd>{fmt(lp.v)}</dd><dt>딸깍</dt><dd>{fmt(lp.o)}</dd><dt>딸깍률</dt><dd>{pct(lp.o, lp.v)}</dd><dt>댓글</dt><dd>{fmt(lp.c)}</dd></dl>
                    </div>
                  </section>
                )}
                <section className="card">
                  <h2>딸깍 많은 Prompt · {span}일</h2>
                  {topRows.length ? <Bars rows={topRows.map(([id, r]) => [byId.get(id)?.title || id, r.o])} /> : <p className="note">0회</p>}
                </section>
                <section className="card">
                  <h2>전체 누적</h2>
                  <div className="latest" style={{ display: 'block' }}>
                    <dl><dt>Prompt</dt><dd>{fmt(d.items.length)}</dd><dt>조회수</dt><dd>{fmt(tot.v)}</dd><dt>딸깍</dt><dd>{fmt(tot.o)}</dd><dt>팔로워</dt><dd>{fmt(d.fol.length)}</dd></dl>
                  </div>
                </section>
              </div>
            </div>
          </>
        )}

        {tab === 'content' && (
          <>
            <div className="shead"><h1>채널 콘텐츠</h1><Link className="btn" href="/upload">+ 올리기</Link></div>
            <div className="scroll">
              <table className="ctab">
                <thead>
                  <tr>
                    <th>Prompt</th><th>공개 상태</th>
                    <th><button className="seg-l" onClick={() => setSort('created')} style={{ border: 0, padding: 0, background: 'none', color: 'inherit', fontWeight: 700 }}>날짜{sort === 'created' ? ' ↓' : ''}</button></th>
                    {([['v', '조회수'], ['o', '딸깍'], ['c', '댓글']] as const).map(([k, l]) => (
                      <th key={k} className="n"><button onClick={() => setSort(k)} style={{ border: 0, padding: 0, background: 'none', color: 'inherit', fontWeight: 700 }}>{l}{sort === k ? ' ↓' : ''}</button></th>
                    ))}
                    <th className="n">딸깍률</th><th className="n">따라 해봄</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((x) => {
                    const p = per.get(x.id)!;
                    return (
                      <tr key={x.id}>
                        <td><div className="ti"><Thumb m={x.thumb} /><div><Link href={'/r/' + x.id}>{x.title}</Link>{!x.official && <small><Link href={'/r/' + x.id + '/media'}>결과물 수정</Link></small>}</div></div></td>
                        <td><span className="pill">{x.official ? '공식' : '공개'}</span></td>
                        <td style={{ whiteSpace: 'nowrap' }}>{x.created ? new Date(x.created).toLocaleDateString('ko-KR') : '-'}</td>
                        <td className="n">{fmt(p.v)}</td><td className="n">{fmt(p.o)}</td><td className="n">{fmt(p.c)}</td>
                        <td className="n">{pct(p.o, p.v)}</td><td className="n">{fmt(p.t)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === 'analytics' && (
          <>
            <div className="shead"><h1>채널 분석</h1>{Seg}</div>
            {Kpis}
            <section className="card">
              <h2>날짜별 조회수와 딸깍</h2>
              <div className="legend"><span><i style={{ background: 'var(--mute)' }} />조회수</span><span><i style={{ background: 'var(--key)' }} />딸깍</span></div>
              <Line days={days} a={sv} b={so} />
            </section>
            <div className="sgrid" style={{ marginTop: 16 }}>
              <section className="card">
                <h2>Prompt별 실적 · {span}일</h2>
                <div className="scroll">
                  <table className="ctab">
                    <thead><tr><th>Prompt</th><th className="n">조회수</th><th className="n">딸깍</th><th className="n">딸깍률</th></tr></thead>
                    <tbody>
                      {topRows.map(([id, r]) => (
                        <tr key={id}><td><Link href={'/r/' + id}>{byId.get(id)?.title || id}</Link></td><td className="n">{fmt(r.v)}</td><td className="n">{fmt(r.o)}</td><td className="n">{pct(r.o, r.v)}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
              <section className="card">
                <h2>어디서 왔나</h2>
                {srcRows.length ? <Bars rows={srcRows} /> : <p className="note">0회</p>}
              </section>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
