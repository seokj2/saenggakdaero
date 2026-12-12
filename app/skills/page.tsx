import Rank from '@/components/Rank';
import SkillFinder from '@/components/SkillFinder';
import { starData } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: '스킬 순위 · 딸깍연구소' };

export default async function Skills() {
  const sd = await starData();
  return (
    <div className="wrap cols">
      <div className="col"><Rank full stars={sd.stars} growth={sd.growth} updated={sd.updated} /></div>
      <aside className="col"><SkillFinder stars={sd.stars} /></aside>
    </div>
  );
}
