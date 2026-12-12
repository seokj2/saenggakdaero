import Link from 'next/link';
import type { HotItem } from '@/lib/db';
import Rank from './Rank';

export default function Sidebar({ stars, growth, updated, hot }: {
  stars: Record<string, number>; growth: Record<string, number>; updated: string | null; hot: HotItem[];
}) {
  return (
    <aside className="col">
      {hot.length > 0 && (
        <section className="mod livebox">
          <div className="t"><h2><i className="live" />지금 난리난 ㄸㄲ</h2></div>
          <div className="b">
            <ol className="hot">
              {hot.slice(0, 8).map((x, k) => (
                <li key={x.href}><Link href={x.href}><span className="n mono">{k + 1}</span><span><span className={'hk ' + x.kind}>{x.kind === 'recipe' ? 'ㄸㄲ' : '스킬'}</span>{x.title}</span><span className="hm">{x.metric}</span></Link></li>
              ))}
            </ol>
          </div>
        </section>
      )}
      <Rank stars={stars} growth={growth} updated={updated} />
    </aside>
  );
}
