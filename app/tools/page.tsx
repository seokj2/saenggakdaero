import ToolGrid from '@/components/ToolGrid';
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
        <div className="b"><ToolGrid tools={TOOLS} logos={st.logos} /></div>
      </section></div>
    </div>
  );
}
