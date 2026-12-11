'use client';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { resetMe } from '@/lib/useMe';

const RESERVED = ['saenggakdaero', 'admin', 'official', 'support', 'help', 'login', 'upload'];

function Welcome() {
  const next = useSearchParams().get('next') || '/';
  const [h, setH] = useState('');
  const [n, setN] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => {
    browserClient()?.auth.getUser().then(({ data }) => {
      const md = data.user?.user_metadata || {};
      setN(String(md.name || md.full_name || md.nickname || '').slice(0, 30));
    });
  }, []);
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod dt"><div className="b">
        <h1>반가워요</h1>
        <form className="sh" style={{ maxWidth: 420 }} onSubmit={async (e) => {
          e.preventDefault();
          const handle = h.trim().toLowerCase();
          if (!/^[a-z0-9_]{3,24}$/.test(handle)) { setMsg('아이디는 영문 소문자, 숫자, 밑줄로 3~24자예요.'); return; }
          if (RESERVED.includes(handle)) { setMsg('쓸 수 없는 아이디예요.'); return; }
          const sb = browserClient()!;
          const { data } = await sb.auth.getUser();
          if (!data.user) { location.href = '/login'; return; }
          const { error } = await sb.from('profiles').insert({ id: data.user.id, handle, name: n.trim().slice(0, 30) || handle });
          if (error) { setMsg(error.code === '23505' ? '이미 있는 아이디예요.' : '저장하지 못했어요. 다시 시도해 주세요.'); return; }
          resetMe();
          location.href = next;
        }}>
          <label className="f" htmlFor="wh">아이디 <span style={{ fontWeight: 400, color: 'var(--mute)' }}>내 페이지 주소가 돼요</span></label>
          <input type="text" id="wh" value={h} onChange={(e) => setH(e.target.value)} maxLength={24} placeholder="예: junseok" autoComplete="off" />
          <label className="f" htmlFor="wn">이름</label>
          <input type="text" id="wn" value={n} onChange={(e) => setN(e.target.value)} maxLength={30} />
          <div className="acts" style={{ marginTop: 14 }}><button type="submit" className="btn">시작하기</button></div>
          <p className="msg err">{msg}</p>
        </form>
      </div></section></div>
    </div>
  );
}
export default function Page() { return <Suspense><Welcome /></Suspense>; }
