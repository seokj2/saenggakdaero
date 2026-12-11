import Link from 'next/link';
import type { Recipe } from '@/lib/seed';
import Rank from './Rank';
import SkillFinder from './SkillFinder';
import LoginBox from './LoginBox';

export default function Sidebar({ stars, growth, updated, popular }: {
  stars: Record<string, number>; growth: Record<string, number>; updated: string | null; popular: Recipe[];
}) {
  return (
    <aside className="col">
      <LoginBox />
      <SkillFinder stars={stars} />
      <Rank stars={stars} growth={growth} updated={updated} />
      {!!popular.length && (
        <section className="mod">
          <div className="t"><h2>인기 레시피</h2></div>
          <div className="b">
            <ol className="hot">
              {popular.map((x, k) => (
                <li key={x.id}><Link href={'/r/' + x.id}><span className="n mono">{k + 1}</span><span>{x.title}</span><span /></Link></li>
              ))}
            </ol>
          </div>
        </section>
      )}
    </aside>
  );
}
