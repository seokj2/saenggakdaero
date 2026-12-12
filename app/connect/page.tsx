import Copy from '@/components/Copy';

export const metadata = { title: 'Claude에 연결 · 딸깍연구소' };

export default function Connect() {
  const url = (process.env.NEXT_PUBLIC_SITE_URL || 'https://saenggakdaero.vercel.app') + '/api/mcp';
  const use = [
    '내 사진을 게임 화면처럼 바꾸고 싶어. 딸깍연구소에 맞는 레시피 있어?',
    '발표자료 만드는 데 쓸 스킬 딸깍연구소에서 찾아줘',
    '딸깍연구소에서 3D 쇼츠 레시피 가져와서 내 주제로 바꿔줘',
  ];
  const make = [
    '방금 만든 프롬프트를 딸깍연구소에 레시피로 올려줘',
    '딸깍연구소에 내 레시피 목록이랑 딸깍 수 보여줘',
  ];
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod dt"><div className="b">
        <h1>Claude에 딸깍연구소 연결</h1>
        <div className="gs"><div className="gh"><span className="no mono">1</span>커넥터 추가</div>
          <div className="gb">Claude에서 <b>설정 → 커넥터 → 커스텀 커넥터 추가</b>. 이름은 딸깍연구소, 주소는 아래를 붙여넣으세요.
            <div className="cmd" style={{ marginTop: 8 }}><code className="mono">{url}</code><Copy text={url} /></div>
            <div className="lk"><a href={'https://claude.ai/customize/connectors?modal=add-custom-connector&connectorName=' + encodeURIComponent('딸깍연구소') + '&connectorUrl=' + encodeURIComponent(url)} target="_blank" rel="noopener">Claude에 바로 추가 ↗</a></div>
          </div></div>
        <div className="gs"><div className="gh"><span className="no mono">2</span>로그인하고 허용</div>
          <div className="gb">딸깍연구소 로그인 창이 뜨면 카카오나 구글로 로그인하고 <b>허용</b>을 누르세요.</div></div>
        <div className="gs"><div className="gh"><span className="no mono">3</span>Claude에게 말하기</div>
          <div className="gb">
            <h3 className="ch">필요한 거 찾기</h3>
            {use.map((t) => <div className="cmd" key={t}><span>{t}</span><Copy text={t} /></div>)}
            <h3 className="ch">내 레시피 올리기</h3>
            {make.map((t) => <div className="cmd" key={t}><span>{t}</span><Copy text={t} /></div>)}
          </div></div>
        <p className="note">Claude 무료 플랜은 커스텀 커넥터를 1개만 연결할 수 있어요.</p>
      </div></section></div>
    </div>
  );
}
