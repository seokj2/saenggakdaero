import { Suspense } from 'react';
import Feed from '@/components/Feed';
import Sidebar from '@/components/Sidebar';
import { allRecipes, counts, hotItems, profileNames, starData } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [list, sd, c] = await Promise.all([allRecipes(), starData(), counts()]);
  const [names, hot] = await Promise.all([profileNames(list.map((x) => x.author)), hotItems(list, sd.growth)]);
  const fresh = [...list].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 5);
  return (
    <div className="wrap cols">
      <div className="col">
        <Suspense><Feed list={list} names={names} ddk={c.ddk} /></Suspense>
      </div>
      <Sidebar stars={sd.stars} growth={sd.growth} updated={sd.updated} hot={hot} fresh={fresh} />
    </div>
  );
}
