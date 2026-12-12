'use client';
import { useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { useMe, resetMe } from '@/lib/useMe';
import { Avatar } from './Avatar';

export default function ProfileEdit({ id, name, bio, skill, insta, avatar }: { id?: string; name: string; bio: string; skill: string; insta: string; avatar?: string | null }) {
  const me = useMe();
  const [v, setV] = useState({ name, bio, skill, insta });
  const [msg, setMsg] = useState('');
  const [av, setAv] = useState(avatar || null);
  const [busy, setBusy] = useState(false);
  if (!me || !id || me.id !== id) return null;
  return (
    <>
    <p style={{ marginTop: 12 }}><a href="/connect">Claude에 딸깍연구소 연결하기</a></p>
    <details className="pd" open={!bio && !insta}>
      <summary>프로필 편집</summary>
      <form className="sh" onSubmit={async (e) => {
        e.preventDefault();
        const ig = v.insta.trim().replace(/^@/, '');
        if (ig && !/^[A-Za-z0-9._]{1,30}$/.test(ig)) { setMsg('인스타 아이디는 영문, 숫자, 점, 밑줄만 쓸 수 있어요.'); return; }
        const { error } = await browserClient()!.from('profiles').update({
          name: v.name.trim().slice(0, 30) || me.handle, bio: v.bio.trim().slice(0, 80), skill: v.skill.trim().slice(0, 40), insta: ig,
        }).eq('id', me.id);
        setMsg(error ? '저장하지 못했어요. 다시 시도해 주세요.' : '저장했어요.');
      }}>
        <div className="pav">
          <Avatar k={me.handle} name={v.name} big src={av} />
          <label htmlFor="pfa">{busy ? '올리는 중…' : '사진 바꾸기'}</label>
          <input type="file" id="pfa" accept="image/png,image/jpeg,image/webp" hidden disabled={busy} onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            setBusy(true); setMsg('');
            try {
              const blob = await square(f, 400);
              const sb = browserClient()!;
              const path = `${me.id}/avatar-${Date.now()}.jpg`;
              const { error } = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' });
              if (error) throw error;
              const url = sb.storage.from('media').getPublicUrl(path).data.publicUrl;
              const { error: e2 } = await sb.from('profiles').update({ avatar: url }).eq('id', me.id);
              if (e2) throw e2;
              setAv(url); resetMe(); setMsg('사진을 바꿨어요.');
            } catch { setMsg('사진을 올리지 못했어요. 다시 시도해 주세요.'); }
            setBusy(false);
          }} />
          {av && <button type="button" className="pavdel" onClick={async () => { await browserClient()!.from('profiles').update({ avatar: null }).eq('id', me.id); setAv(null); resetMe(); }}>사진 지우기</button>}
        </div>
        <label className="f" htmlFor="pfn">이름</label>
        <input type="text" id="pfn" maxLength={30} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
        <label className="f" htmlFor="pfb">한 줄 소개</label>
        <input type="text" id="pfb" maxLength={80} value={v.bio} onChange={(e) => setV({ ...v, bio: e.target.value })} placeholder="예: 내 사진을 게임 화면으로 바꾸는 걸 제일 잘해요" />
        <label className="f" htmlFor="pfs">잘하는 것</label>
        <input type="text" id="pfs" maxLength={40} value={v.skill} onChange={(e) => setV({ ...v, skill: e.target.value })} placeholder="예: 사진 스타일 변환, 광고 영상" />
        <label className="f" htmlFor="pfi">인스타 아이디</label>
        <input type="text" id="pfi" maxLength={31} value={v.insta} onChange={(e) => setV({ ...v, insta: e.target.value })} placeholder="아이디만, @ 없이" />
        <div className="acts" style={{ marginTop: 12 }}><button type="submit" className="btn">저장</button></div>
        <p className="msg">{msg}</p>
      </form>
    </details>
    </>
  );
}

// 가운데를 정사각형으로 잘라 작게 줄여요 (용량 절약)
async function square(f: File, size: number): Promise<Blob> {
  const img = await createImageBitmap(f);
  const s = Math.min(img.width, img.height);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
  return await new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('blob'))), 'image/jpeg', 0.85));
}
