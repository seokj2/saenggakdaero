'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { Mark } from '@/components/Mark';

type D = { authorization_id?: string; client?: { name?: string; logo_uri?: string }; scope?: string; redirect_url?: string; redirect_uri?: string };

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
  const app = d?.client?.name || 'AI 앱';
  const logo = d?.client?.logo_uri && /^https:\/\/[^"'<>\s]+$/.test(d.client.logo_uri) ? d.client.logo_uri : '';
  const host = (() => { try { return new URL(d?.redirect_uri || '').host; } catch { return '알 수 없음'; } })();
  return (
    <div className="loginpg consent">
      <section className="mod dt"><div className="b">
        {err ? <p className="err">{err}</p> : !d ? <p className="empty">불러오는 중…</p> : <>
          <div className="pair">
            <span className="cl">{logo ? <img src={logo} alt="" /> : <b>{app[0]}</b>}</span>
            <span className="dots" aria-hidden><i /><i /><i /></span>
            <span className="lmark"><Mark size={56} /></span>
          </div>
          <h1>{app} 연결</h1>
          <p className="lead"><b>{app}</b>에서 내 딸깍 계정으로</p>
          <ul className="perm">
            <li>Prompt 찾고 읽기</li>
            <li>내 이름으로 Prompt 올리고 고치기</li>
            <li>내 Prompt 숫자 보기</li>
          </ul>
          <div className="oauth">
            <button className="btn wide" disabled={busy} onClick={() => decide(true)}>허용</button>
            <button className="nob" disabled={busy} onClick={() => decide(false)}>거부</button>
          </div>
          <p className="note">돌아갈 곳 <b>{host}</b> · 직접 연결한 게 아니면 거부하세요</p>
        </>}
      </div></section>
    </div>
  );
}
export default function Page() { return <Suspense><Consent /></Suspense>; }
