import Link from 'next/link';
import type { Recipe } from '@/lib/seed';
import type { HotItem } from '@/lib/db';
import Rank from './Rank';
import LoginBox from './LoginBox';

// 지금 뜨는: 최근 24시간 딸깍이 있는 레시피 + 별이 오르는 스킬. 아직 없으면 새로 올라온 레시피를 그대로 그렇게 보여줘요.
export default function Sidebar({ stars, growth, updated, hot, fresh }: {
  stars: Record<string, number>; growth: Record<string, number>; updated: string | null; hot: HotItem[]; fresh: Recipe[];
}) {
  return (
    <aside className="col">
      <LoginBox />
      <section className="mod livebox">
        {hot.length ? (
          <>
            <div className="t"><h2><i className="live" />지금 뜨는</h2></div>
            <div className="b">
              <ol className="hot">
                {hot.slice(0, 8).map((x, k) => (
                  <li key={x.href}><Link href={x.href}><span className="n mono">{k + 1}</span><span><span className={'hk ' + x.kind}>{x.kind === 'recipe' ? '레시피' : '스킬'}</span>{x.title}</span><span className="hm">{x.metric}</span></Link></li>
                ))}
              </ol>
            </div>
          </>
        ) : (
          <>
            <div className="t"><h2>새로 올라온</h2></div>
            <div className="b">
              <ol className="hot">
                {fresh.map((x, k) => (
                  <li key={x.id}><Link href={'/r/' + x.id}><span className="n mono">{k + 1}</span><span>{x.title}</span><span /></Link></li>
                ))}
              </ol>
            </div>
          </>
        )}
      </section>
      <Rank stars={stars} growth={growth} updated={updated} />
    </aside>
  );
}
