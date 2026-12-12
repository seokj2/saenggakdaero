import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Avatar } from '@/components/Avatar';
import Thumb from '@/components/Thumb';
import ProfileEdit from '@/components/ProfileEdit';
import AvatarEdit from '@/components/AvatarEdit';
import { FollowButton } from '@/components/RecipeParts';
import { allRecipes, counts, getProfile } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function ProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const p = await getProfile(handle);
  if (!p) notFound();
  const [list, c] = await Promise.all([allRecipes(), counts()]);
  const rs = list.filter((x) => x.author === handle);
  const ddk = rs.reduce((a, x) => a + (c.ddk[x.id] || 0), 0);
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod dt"><div className="b">
        <div className="crumb"><Link href="/">홈</Link> › <Link href="/creators">크리에이터</Link> › {p.name}</div>
        <div className="prof">
          <div className="phd">
            <AvatarEdit id={p.id} handle={handle} name={p.name} avatar={p.avatar} />
            <div>
              <h1>{p.name}</h1>
              <div className="handle">@{handle}</div>
              <div className="stats"><span><b>{rs.length}</b> Prompt</span><span><b>{c.followers[handle] || 0}</b> 팔로워</span><span><b>{ddk}</b> 딸깍</span></div>
            </div>
          </div>
          {p.bio && <p style={{ margin: '12px 0 0' }}>{p.bio}</p>}
          {p.skill && <p className="note">잘하는 것 · {p.skill}</p>}
          <div className="acts" style={{ marginTop: 12 }}>
            <FollowButton target={handle} />
            {p.insta && (p.insta_verified || p.official) && <>
              <a className="btn" href={'https://ig.me/m/' + p.insta} target="_blank" rel="noopener">인스타 DM으로 의뢰하기</a>
              <a className="igv" href={'https://www.instagram.com/' + p.insta + '/'} target="_blank" rel="noopener">@{p.insta}{p.insta_verified && <span title="인증된 인스타 계정"> ✓</span>}</a>
            </>}
          </div>
          <ProfileEdit id={p.id} name={p.name} bio={p.bio} skill={p.skill} insta={p.insta || ''} verified={!!p.insta_verified} />
          <div className="thumbs" style={{ marginTop: 16 }}>
            {rs.length ? rs.map((x) => <Thumb key={x.id} x={x} />) : <p style={{ margin: 0 }}>아직 올린 Prompt가 없어요.</p>}
          </div>
        </div>
      </div></section></div>
    </div>
  );
}
