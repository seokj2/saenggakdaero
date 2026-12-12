import Link from 'next/link';
import ToolGrid from '@/components/ToolGrid';
import { Mark } from '@/components/Mark';
import { settings } from '@/lib/db';
import { TOOLS } from '@/lib/seed';

export const dynamic = 'force-dynamic';
export const metadata = { title: '도구 연결 · 딸깍연구소' };

export default async function Tools() {
  const st = await settings();
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod" id="tools">
        <div className="t"><h2>도구 연결 레시피</h2></div>
        <div className="b">
          <Link className="selfc" href="/connect">
            <Mark size={44} />
            <span><b>딸깍연구소</b><small>Claude에서 레시피와 스킬을 바로 찾고, 내 레시피를 올려요</small></span>
            <span className="go">연결하기</span>
          </Link>
          <ToolGrid tools={TOOLS} logos={st.logos} />
        </div>
      </section></div>
    </div>
  );
}
