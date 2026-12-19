import Link from 'next/link';
import { notFound } from 'next/navigation';
import Thumb from '@/components/Thumb';
import Copy from '@/components/Copy';
import TrySkill from '@/components/TrySkill';
import { AiButtons } from '@/components/RecipeParts';
import AdminSkillLink from '@/components/AdminSkillLink';
import { allRecipes, counts, profileNames, starData } from '@/lib/db';
import { fmtStars, installCmd } from '@/lib/seed';
import { allSkills } from '@/lib/skills';

export const dynamic = 'force-dynamic';

function AgentPrompt({ p }: { p: string }) {
  return (
    <>
      <AiButtons p={p} ai={['code']} rid="skill-agent" />
      <details className="pd"><summary>프롬프트 보기</summary><pre className="p">{p}</pre></details>
    </>
  );
}

export default async function SkillPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const r = (await allSkills()).find((s) => s.id === id);
  if (!r) notFound();
  const [list, sd, c] = await Promise.all([allRecipes(), starData(), counts()]);
  const intros = list.filter((x) => x.skills.includes(r.id))
    .sort((a, b) => (c.ddk[b.id] || 0) - (c.ddk[a.id] || 0) || b.createdAt - a.createdAt);
  const names = await profileNames(intros.map((x) => x.author));
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod dt"><div className="b">
        <div className="crumb"><Link href="/">홈</Link> › <Link href="/skills">스킬 순위</Link> › {r.r}</div>
        <h1>{r.r}</h1>
        <AdminSkillLink repo={r.r} />
        <p style={{ margin: 0, fontSize: 15 }}>{r.ko}</p>
        {r.about && <p style={{ margin: '12px 0 0' }}>{r.about}</p>}
        {r.use && <div className="uses" style={{ marginTop: 12 }}>{r.use.map((u) => <span key={u}>{u}</span>)}</div>}

        {r.agent ? (
          <>
            <h3 id="agent">Claude Code에 맡기기</h3>
            <p className="note" style={{ margin: '0 0 8px' }}>{r.need}</p>
            <AgentPrompt p={r.agent} />
          </>
        ) : (
          <>
            <h3>설치 없이 바로 써보기</h3>
            <TrySkill r={r} initial={r.use?.[0] || ''} />
          </>
        )}

        <h3>이 스킬 소개·ㄸㄲ</h3>
        {intros.length ? <div className="thumbs">{intros.map((x) => <Thumb key={x.id} x={x} by={names[x.author]} />)}</div>
          : <p className="note" style={{ margin: 0 }}>아직 소개 영상이 없어요. <Link href={'/upload?skill=' + encodeURIComponent(r.r)}>소개 영상 올리기</Link></p>}

        {r.sk.length > 0 && <>
        <h3>마음에 들면 설치해서 계속 쓰기</h3>
        <p className="note" style={{ margin: '0 0 8px' }}>Claude Code나 터미널에 붙여넣으면 설치돼요.</p>
        <div className="scroll"><table className="tb"><thead><tr><th>스킬</th><th>설명</th><th>설치 명령</th></tr></thead><tbody>
          {r.sk.map(([n, d]) => { const cmd = installCmd(r, n); return (
            <tr key={n}><td><b>{n}</b></td><td>{d}</td><td><div className="cmd"><code className="mono">{cmd}</code><Copy text={cmd} /></div></td></tr>
          ); })}
        </tbody></table></div></>}
        <table className="kv" style={{ marginTop: 16 }}><tbody>
          <tr><th>저장소</th><td><a href={'https://github.com/' + r.r} target="_blank" rel="noopener">github.com/{r.r} ↗</a></td></tr>
          <tr><th>GitHub 별</th><td className="mono">★ {fmtStars(sd.stars[r.r] ?? r.st)}</td></tr>
          {r.need && <tr><th>필요한 것</th><td>{r.need}</td></tr>}
        </tbody></table>
      </div></section></div>
    </div>
  );
}
