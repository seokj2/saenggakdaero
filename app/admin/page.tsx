'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { useMe } from '@/lib/useMe';

type Row = { user_id: string; insta: string; code: string; status: string; created_at: string; profiles: { handle: string; name: string } | null };

export default function Admin() {
  const me = useMe();
  const [rows, setRows] = useState<Row[]>([]);
  const [show, setShow] = useState<'pending' | 'all'>('pending');
  const load = () => {
    let q = browserClient()!.from('insta_verifications').select('user_id,insta,code,status,created_at,profiles(handle,name)').order('created_at', { ascending: false }).limit(200);
    if (show === 'pending') q = q.eq('status', 'pending');
    q.then(({ data }) => setRows((data as unknown as Row[]) || []));
  };
  useEffect(() => { if (me?.isAdmin) load(); }, [me, show]); // eslint-disable-line react-hooks/exhaustive-deps
  if (me === undefined) return null;
  if (!me?.isAdmin) return <div className="narrow"><section className="mod dt"><div className="b"><p>관리자만 볼 수 있어요.</p></div></section></div>;
  const decide = async (uid: string, ok: boolean) => {
    await browserClient()!.rpc('decide_insta_verify', { target: uid, ok });
    load();
  };
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod">
        <div className="t"><h2>인스타 인증</h2>
          <span><button aria-pressed={show === 'pending'} onClick={() => setShow('pending')}>대기</button> <button aria-pressed={show === 'all'} onClick={() => setShow('all')}>전체</button></span>
        </div>
        <div className="b scroll">
          {rows.length ? (
            <table className="tb"><thead><tr><th>회원</th><th>인스타</th><th>코드</th><th>요청</th><th>상태</th><th /></tr></thead><tbody>
              {rows.map((r) => (
                <tr key={r.user_id}>
                  <td><Link href={'/u/' + (r.profiles?.handle || '')}>{r.profiles?.name || '?'}</Link></td>
                  <td><a href={'https://www.instagram.com/' + r.insta + '/'} target="_blank" rel="noopener">@{r.insta}</a></td>
                  <td className="mono">{r.code}</td>
                  <td>{new Date(r.created_at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</td>
                  <td>{r.status === 'pending' ? '대기' : r.status === 'verified' ? '인증' : '거절'}</td>
                  <td style={{ whiteSpace: 'nowrap' }}>
                    {r.status !== 'verified' && <button className="btn" onClick={() => decide(r.user_id, true)}>인증</button>}{' '}
                    {r.status === 'pending' && <button onClick={() => decide(r.user_id, false)}>거절</button>}
                  </td>
                </tr>
              ))}
            </tbody></table>
          ) : <p className="empty">{show === 'pending' ? '대기 중인 요청이 없어요.' : '요청이 없어요.'}</p>}
        </div>
      </section></div>
    </div>
  );
}
