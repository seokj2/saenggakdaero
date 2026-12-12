'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase';

type D = { authorization_id?: string; client?: { name?: string }; scope?: string; redirect_url?: string; redirect_uri?: string };

function Consent() {
  const id = useSearchParams().get('authorization_id') || '';
  const [d, setD] = useState<D | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const sb = browserClient();
    if (!sb || !id) { setErr('잘못된 연결 요청이에요.'); return; }
    sb.auth.getUser().then(async ({ data }) => {
      if (!data.user) { location.href = '/login?next=' + encodeURIComponent('/oauth/consent?authorization_id=' + id); return; }
      const { data: det, error } = await sb.auth.oauth.getAuthorizationDetails(id);
      if (error || !det) { console.error('[consent]', error); setErr('연결 요청을 불러오지 못했어요. 처음부터 다시 연결해 주세요. (' + ([(error as { code?: string } | null)?.code, error?.message].filter(Boolean).join(': ') || '내용 없음') + ')'); return; }
      const x = det as D;
      if (!x.authorization_id && x.redirect_url) { location.href = x.redirect_url; return; }
      setD(x);
    });
  }, [id]);
  const decide = async (ok: boolean) => {
    const sb = browserClient(); if (!sb) return;
    setBusy(true);
    const r = ok ? await sb.auth.oauth.approveAuthorization(id, { skipBrowserRedirect: true })
      : await sb.auth.oauth.denyAuthorization(id, { skipBrowserRedirect: true });
    const to = (r.data as { redirect_url?: string } | null)?.redirect_url;
    if (to) location.href = to; else { setErr('처리하지 못했어요. 다시 시도해 주세요.'); setBusy(false); }
  };
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod dt"><div className="b" style={{ maxWidth: 460 }}>
        {err ? <p className="err">{err}</p> : !d ? <p className="empty">불러오는 중…</p> : <>
          <h1>{d.client?.name || 'AI 앱'} 연결</h1>
          <p>{d.client?.name || '이 앱'}이 내 딸깍연구소 계정으로 아래 일을 할 수 있게 돼요.</p>
          <p className="note">돌아갈 곳: <b>{(() => { try { return new URL(d.redirect_uri || '').host; } catch { return '알 수 없음'; } })()}</b> · 직접 연결한 게 아니면 거부하세요.</p>
          <ul>
            <li>레시피 찾기, 읽기</li>
            <li>내 이름으로 레시피 올리기, 고치기</li>
            <li>내 레시피 숫자 보기</li>
          </ul>
          <div className="acts" style={{ marginTop: 16 }}>
            <button className="btn" disabled={busy} onClick={() => decide(true)}>허용</button>
            <button disabled={busy} onClick={() => decide(false)}>거부</button>
          </div>
        </>}
      </div></section></div>
    </div>
  );
}
export default function Page() { return <Suspense><Consent /></Suspense>; }
