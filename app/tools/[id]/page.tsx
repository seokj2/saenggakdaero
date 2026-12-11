import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AiButtons } from '@/components/RecipeParts';
import { settings } from '@/lib/db';
import { TOOLS } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export default async function ToolPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const t = TOOLS.find((x) => x.id === id);
  if (!t) notFound();
  const st = await settings();
  const sub = t.j === '를' ? '가' : '이';
  const signup = t.id === 'higgsfield' && st.refs.higgsfield ? st.refs.higgsfield : t.s;
  const p = `${t.n}${t.j} Claude에 연결해서 ${t.w} 작업을 하고 싶어. 설정은 최대한 네가 알아서 처리하고, 나한테는 꼭 필요한 것만 짧게 말해줘.
1. ${t.n}${sub} 이미 연결돼 있는지 네가 먼저 확인해. 연결돼 있으면 바로 4번으로 가.
2. 안 돼 있으면 네가 직접 ${t.n} 연결 버튼을 찾아서 대화에 띄워줘. 나한테는 "이 버튼 누르고 로그인 후 허용" 한 줄만 말해줘.
   연결 버튼이 안 뜨면 커넥터 설정 페이지 링크(https://claude.ai/customize/connectors)를 주고, 거기서 ${t.n}${t.j} 찾아 연결하라고 해줘.
3. 내가 ${t.n} 계정이 없다고 하면 가입 링크(${signup})를 주고, 가입하면 이어서 진행해.
4. 연결되면 제대로 되는지 네가 직접 테스트하고, 바로 "${t.first}"를 실행해. 필요한 내용만 나한테 물어봐.`;
  const gp = `@${t.n} 이거 해줘: ${t.first}. 필요한 건 짧게만 물어봐.`;
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod dt"><div className="b">
        <div className="crumb"><Link href="/">홈</Link> › <Link href="/tools">도구 연결</Link> › {t.n}</div>
        <h1>{t.n} 연결하기</h1>
        <p style={{ margin: 0, fontSize: 14 }}>{t.w} · {t.pay}</p>
        <h3>먼저 준비해 주세요</h3>
        <div className="gs"><div className="gh"><span className="no mono">1</span>{t.n} 계정 만들기</div>
          <div className="gb">계정이 있으면 로그인만 해두세요.<div className="lk">
            <a href={signup} target="_blank" rel="noopener">{t.n} 가입 ↗</a>
            {signup !== t.s && <span className="badge-ref">추천 링크 포함</span>}
          </div></div></div>

        <h2 style={{ marginTop: 28 }}>Claude로 하기</h2>
        <pre className="p">{p}</pre>
        <AiButtons p={p} ai={['claude']} rid={'tool-' + t.id} />

        <h2 style={{ marginTop: 28 }}>ChatGPT로 하기</h2>
        <div className="gs"><div className="gh"><span className="no mono">1</span>ChatGPT에 {t.n} 연결</div>
          <div className="gb">ChatGPT에서 <b>설정 → 플러그인</b>으로 가서 {t.n}{t.j} 찾아 <b>연결</b>을 누르고, 로그인한 뒤 허용하세요. 목록에 없으면 아직 ChatGPT에서는 안 되는 거예요.</div></div>
        <div className="gs"><div className="gh"><span className="no mono">2</span>이 프롬프트 보내기</div>
          <div className="gb"><pre className="p">{gp}</pre><AiButtons p={gp} ai={['gpt']} rid={'tool-' + t.id} /></div></div>
      </div></section></div>
    </div>
  );
}
