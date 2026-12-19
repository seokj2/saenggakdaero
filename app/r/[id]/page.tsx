import Link from 'next/link';
import TryScroll from '@/components/TryScroll';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { counts, getRecipe, okMedia, profileMeta, settings } from '@/lib/db';
import { serverClient } from '@/lib/supabase';
import { type Media } from '@/lib/seed';
import { allSkills } from '@/lib/skills';
import { Avatar } from '@/components/Avatar';
import { AiButtons, Carousel, Comments, DeleteRecipe, FillSteps, FollowButton, OwnerMediaLink, OwnerStats, Report, TryUpload, Viewed } from '@/components/RecipeParts';
import Copy from '@/components/Copy';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const x = await getRecipe((await params).id);
  if (!x) return { title: '딸깍' };
  const img = x.medias.find((m) => !m.video)?.src || x.medias[0]?.poster;
  return { title: x.title + ' · 딸깍', openGraph: { title: x.title, images: img ? [img] : undefined } };
}

const isHiggs = (u: string) => /higgsfield/.test(u);

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const x = await getRecipe((await params).id);
  if (!x) notFound();
  const [{ names, avatars }, st, c] = await Promise.all([profileMeta([x.author]), settings(), counts()]);
  const ddk = c.ddk[x.id] || 0;
  const sb = await serverClient();
  let tries: { m: Media; by: string; name: string }[] = [];
  if (sb) {
    const { data } = await sb.from('tries').select('media, profiles(handle,name)').eq('recipe_id', x.id).order('created_at', { ascending: false }).limit(30);
    tries = ((data || []) as unknown as { media: Media; profiles: { handle: string; name: string } | null }[])
      .filter((t) => okMedia(t.media))
      .map((t) => ({ m: t.media, by: t.profiles?.handle || '', name: t.profiles?.name || '회원' }));
  }
  const ownRef = x.refLink && x.medias.length ? x.refLink : undefined;
  const higgsRef = ownRef && isHiggs(ownRef) ? ownRef : st.refs.higgsfield;
  const name = names[x.author] || x.author;
  const SKILLS = await allSkills();
  const skills = x.skills.map((id) => SKILLS.find((s) => s.id === id)).filter(Boolean);
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod dt"><div className="b">
        <Viewed rid={x.id} />
        <div className="crumb"><Link href="/">홈</Link> › <Link href="/">프롬프트 ㄸㄲ</Link> › {x.title}</div>
        <div className="post">
          <div className="ph">
            <Link className="who" href={'/u/' + x.author}><Avatar k={x.author} name={name} src={avatars[x.author]} /><b>{name}</b></Link>
            <FollowButton target={x.author} />
          </div>
          <Carousel medias={x.medias} firstIsOriginal={x.firstIsOriginal} tries={tries} />
          <h1>{x.title}</h1>
          {ddk > 0 && <div className="ddkline"><b>{ddk.toLocaleString()}</b> 딸깍</div>}
          <OwnerStats rid={x.id} authorId={x.authorId} official={x.official} tries={tries.length} />
          {skills.map((s) => <Link key={s!.id} className="skchip" href={'/skills/' + s!.id}>{s!.sk.length ? '/' + (s!.sk.length === 1 ? s!.sk[0][0] : s!.r.split('/')[1]) : s!.r.split('/')[1]}</Link>)}
          <div id="try" /><TryScroll />

          {x.prep && (
            <>
              <h3>먼저 준비해 주세요</h3>
              {x.prep.map((m, i) => (
                <div className="gs" key={i}>
                  <div className="gh"><span className="no mono">{i + 1}</span>{m[0]}</div>
                  <div className="gb">{m[1]}<div className="lk" style={m[1] ? undefined : { marginTop: 0 }}>
                    {m[2].map(([u, l]) => {
                      const ref = isHiggs(u) && st.refs.higgsfield;
                      return <a key={u} href={ref || u} target="_blank" rel={ref ? 'noopener sponsored' : 'noopener'}>{l} ↗{ref && <span className="badge-ref">추천 링크 포함</span>}</a>;
                    })}
                  </div></div>
                </div>
              ))}
            </>
          )}

          {x.fill ? (
            <>
              <FillSteps x={x} />
              {x.fnote && <p className="note" dangerouslySetInnerHTML={{ __html: x.fnote }} />}
            </>
          ) : x.p2 ? (
            <>
              <h3>순서대로 보내세요</h3>
              <div className="gs"><div className="gh"><span className="no mono">1</span>기획 프롬프트 보내기</div>
                <div className="gb"><AiButtons p={x.prompt} ai={x.ai} rid={x.id} />
                  <details className="pd"><summary>프롬프트 보기</summary><pre className="p">{x.prompt}</pre></details></div></div>
              <div className="gs"><div className="gh"><span className="no mono">2</span>질문에 답하고 스토리보드가 나오면</div>
                <div className="gb"><pre className="p">{x.p2}</pre><AiButtons p={x.p2} ai={[]} rid={x.id} /></div></div>
            </>
          ) : x.go ? (
            <>
              <div className="acts" style={{ marginTop: 12 }}><Link className="btn" href={x.go}>이걸로 해보기</Link></div>
              {x.fnote && <p className="note" dangerouslySetInnerHTML={{ __html: x.fnote }} />}
            </>
          ) : (
            <>
              <div style={{ marginTop: 12 }}><AiButtons p={x.prompt} ai={x.ai} rid={x.id} higgsRef={higgsRef} /></div>
              {x.needsPhoto && <p className="note">열리면 사진만 첨부해서 보내세요.</p>}
              {x.fnote && <p className="note" dangerouslySetInnerHTML={{ __html: x.fnote }} />}
              <details className="pd"><summary>프롬프트 보기</summary><pre className="p">{x.prompt}</pre>
                {x.example && <><b style={{ fontSize: 13 }}>예시 입력</b><pre className="p">{x.example}</pre></>}</details>
            </>
          )}
          {ownRef && !isHiggs(ownRef) && (
            <p style={{ marginTop: 12 }}><a href={ownRef} target="_blank" rel="noopener sponsored">만든 사람이 쓴 도구 열기 ↗</a><span className="badge-ref">추천 링크 포함</span></p>
          )}

          {!!x.fixes?.length && (
            <>
              <h3>결과가 이상하면 이어서 보내세요</h3>
              <div className="scroll"><table className="tb"><thead><tr><th>이럴 때</th><th>이렇게 보내세요</th><th></th></tr></thead><tbody>
                {x.fixes.map(([w, fp], i) => (
                  <tr key={i}><td>{w}</td><td><code className="mono" style={{ whiteSpace: 'pre-wrap' }}>{fp}</code></td><td><Copy text={fp} /></td></tr>
                ))}
              </tbody></table></div>
            </>
          )}
          <OwnerMediaLink rid={x.id} authorId={x.authorId} empty={!x.medias.length} />
          <TryUpload rid={x.id} count={tries.length} />
          <Comments rid={x.id} />
          <Report target={x.id} />
          <DeleteRecipe rid={x.id} authorId={x.authorId} />
        </div>
      </div></section></div>
    </div>
  );
}
