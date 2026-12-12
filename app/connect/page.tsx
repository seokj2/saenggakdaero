import Copy from '@/components/Copy';

export const metadata = { title: 'Claude에 연결 · 딸깍연구소' };

export default function Connect() {
  const url = (process.env.NEXT_PUBLIC_SITE_URL || 'https://saenggakdaero.vercel.app') + '/api/mcp';
  const tryP = '딸깍연구소에 내 레시피 목록 보여줘';
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod dt"><div className="b">
        <h1>Claude에 딸깍연구소 연결</h1>
        <div className="gs"><div className="gh"><span className="no mono">1</span>커넥터 추가</div>
          <div className="gb">Claude에서 <b>설정 → 커넥터 → 커스텀 커넥터 추가</b>. 이름은 딸깍연구소, 주소는 아래를 붙여넣으세요.
            <div className="cmd" style={{ marginTop: 8 }}><code className="mono">{url}</code><Copy text={url} /></div>
            <div className="lk"><a href="https://claude.ai/customize/connectors" target="_blank" rel="noopener">Claude 커넥터 설정 열기 ↗</a></div>
          </div></div>
        <div className="gs"><div className="gh"><span className="no mono">2</span>로그인하고 허용</div>
          <div className="gb">딸깍연구소 로그인 창이 뜨면 카카오나 구글로 로그인하고 <b>허용</b>을 누르세요.</div></div>
        <div className="gs"><div className="gh"><span className="no mono">3</span>Claude에게 말하기</div>
          <div className="gb"><pre className="p">{tryP}</pre>
            <pre className="p">방금 만든 프롬프트를 &apos;감성 GTA 사진&apos;이라는 제목으로 사진 분류에 올려줘. 결과가 이상할 때 보낼 수정 프롬프트도 3개 같이 넣어줘.</pre>
          </div></div>
      </div></section></div>
    </div>
  );
}
