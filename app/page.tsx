import { Suspense } from 'react';
import Feed from '@/components/Feed';
import Sidebar from '@/components/Sidebar';
import { allRecipes, counts, profileNames, starData } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [list, sd, c] = await Promise.all([allRecipes(), starData(), counts()]);
  const names = await profileNames(list.map((x) => x.author));
  const popular = [...list].filter((x) => c.ddk[x.id]).sort((a, b) => (c.ddk[b.id] || 0) - (c.ddk[a.id] || 0)).slice(0, 5);
  return (
    <div className="wrap cols">
      <div className="col">
        <Suspense><Feed list={list} names={names} ddk={c.ddk} /></Suspense>
      </div>
      <Sidebar stars={sd.stars} growth={sd.growth} updated={sd.updated} popular={popular.length ? popular : list.slice(0, 5)} />
    </div>
  );
}
