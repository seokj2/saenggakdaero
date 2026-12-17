'use client';
import { useEffect, useState } from 'react';
import { useMe } from '@/lib/useMe';

type Row = { id: number; at: string; who: string; kind: 'reel' | 'text' | 'hint' | 'human'; result: string; summary: string; reason: string; err: string };

const KIND = { reel: '릴스', text: '글', hint: '안내', human: '운영자 답장' };
const when = (s: string) => new Date(s).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function Admin() {
  const me = useMe();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [all, setAll] = useState(false);
  const load = () => {
    setRows(null);
    fetch('/api/ig/log').then((r) => r.json()).then((j) => setRows(j.rows || [])).catch(() => setRows([]));
  };
  useEffect(() => { if (me?.isAdmin) load(); }, [me]); // eslint-disable-line react-hooks/exhaustive-deps
  if (me === undefined) return null;
  if (!me?.isAdmin) return <div className="narrow"><section className="mod dt"><div className="b"><p>관리자만 볼 수 있어요.</p></div></section></div>;
  const shown = (rows || []).filter((r) => all || r.kind === 'reel');
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod">
        <div className="t"><h2>인스타 DM</h2>
          <span><button aria-pressed={!all} onClick={() => setAll(false)}>릴스</button> <button aria-pressed={all} onClick={() => setAll(true)}>전체</button> <button onClick={load}>새로고침</button></span>
        </div>
        <div className="b scroll">
          {rows === null ? <p className="empty">불러오는 중</p> : shown.length ? (
            <table className="tb"><thead><tr><th>시간</th><th>보낸 사람</th><th>종류</th><th>결과</th><th>릴스 내용</th><th>판단 이유</th><th>오류</th></tr></thead><tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{when(r.at)}</td>
                  <td className="mono">…{r.who}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>{KIND[r.kind]}</td>
                  <td>{r.result}</td>
                  <td>{r.summary}</td>
                  <td>{r.reason}</td>
                  <td style={{ color: r.err ? '#c0392b' : undefined }}>{r.err === 'text ok' ? '' : r.err}</td>
                </tr>
              ))}
            </tbody></table>
          ) : <p className="empty">기록이 없어요.</p>}
        </div>
      </section></div>
    </div>
  );
}
