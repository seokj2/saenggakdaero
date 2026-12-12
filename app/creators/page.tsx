import Link from 'next/link';
import { allRecipes, counts, profileNames } from '@/lib/db';
import { serverClient } from '@/lib/supabase';
import { CREATORS } from '@/lib/seed';

export const dynamic = 'force-dynamic';
export const metadata = { title: '크리에이터 · 딸깍연구소' };

export default async function Creators() {
  const [list, c] = await Promise.all([allRecipes(), counts()]);
  const handles = [...new Set(list.map((x) => x.author))];
  const names = await profileNames(handles);
  const skill: Record<string, string> = {};
  CREATORS.forEach((x) => (skill[x.handle] = x.skill));
  const sb = await serverClient();
  if (sb) {
    const { data } = await sb.from('profiles').select('handle,skill').in('handle', handles);
    (data || []).forEach((p: { handle: string; skill: string }) => p.skill && (skill[p.handle] = p.skill));
  }
  const rows = handles.map((h) => {
    const rs = list.filter((x) => x.author === h);
    return { h, n: names[h] || h, r: rs.length, f: c.followers[h] || 0, t: rs.reduce((a, x) => a + (c.tries[x.id] || 0), 0) };
  }).sort((a, b) => b.t - a.t || b.f - a.f || b.r - a.r);
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod" id="makers">
        <div className="t"><h2>크리에이터</h2><span>따라 해본 결과가 많은 순</span></div>
        <div className="b scroll"><table className="tb"><thead><tr><th>이름</th><th>잘하는 것</th><th>레시피</th><th>팔로워</th><th>따라 해본 결과</th></tr></thead><tbody>
          {rows.map((o) => (
            <tr key={o.h}><td><Link href={'/u/' + o.h}><b>{o.n}</b></Link></td><td>{skill[o.h] || ''}</td><td className="mono">{o.r}</td><td className="mono">{o.f}</td><td className="mono">{o.t}</td></tr>
          ))}
        </tbody></table></div>
      </section></div>
    </div>
  );
}
