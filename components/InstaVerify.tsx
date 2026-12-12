'use client';
import { useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { OFFICIAL_INSTA } from '@/lib/official';
import Copy from './Copy';

type V = { code: string; insta: string; status: 'pending' | 'verified' | 'rejected' };

// 인스타 인증: 코드를 받아 공식 계정에 DM → 운영자가 확인하면 인증 표시
export default function InstaVerify({ uid, insta, verified }: { uid: string; insta: string; verified: boolean }) {
  const [v, setV] = useState<V | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    browserClient()?.from('insta_verifications').select('code,insta,status').eq('user_id', uid).maybeSingle()
      .then(({ data }) => setV((data as V) || null));
  }, [uid]);
  if (!insta) return null;
  if (verified) return <p className="ivok">✓ @{insta} 인증됨</p>;
  const ask = async () => {
    setErr('');
    const { data, error } = await browserClient()!.rpc('request_insta_verify');
    if (error) setErr('코드를 받지 못했어요. 인스타 아이디를 먼저 저장해 주세요.');
    else setV((data as V[])[0]);
  };
  const stale = v && v.insta !== insta;
  return (
    <div className="iv">
      {!v || stale ? (
        <button type="button" className="btn" onClick={ask}>@{insta} 인증하기</button>
      ) : v.status === 'rejected' ? (
        <>
          <p>인증되지 않았어요. 코드를 다시 받아서 보내 주세요.</p>
          <button type="button" className="btn" onClick={ask}>코드 다시 받기</button>
        </>
      ) : (
        <>
          <p><b>@{insta}</b> 계정으로 <b>@{OFFICIAL_INSTA}</b>에 이 코드를 DM으로 보내 주세요.</p>
          <div className="cmd"><code className="mono">{v.code}</code><Copy text={v.code} /></div>
          <div className="acts" style={{ marginTop: 8 }}>
            <a className="btn" href={'https://ig.me/m/' + OFFICIAL_INSTA} target="_blank" rel="noopener">인스타 DM 열기</a>
          </div>
          <p className="note">확인되면 프로필에 인증 표시가 붙어요.</p>
        </>
      )}
      {err && <p className="note err">{err}</p>}
    </div>
  );
}
