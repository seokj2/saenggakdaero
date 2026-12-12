'use client';
import { useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { useMe, resetMe } from '@/lib/useMe';
import { Avatar } from './Avatar';

// 프로필 맨 위 사진. 내 페이지일 때만 눌러서 바꿀 수 있어요.
export default function AvatarEdit({ id, handle, name, avatar }: { id?: string; handle: string; name: string; avatar?: string | null }) {
  const me = useMe();
  const [av, setAv] = useState(avatar || null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const mine = !!me && !!id && me.id === id;
  if (!mine) return <Avatar k={handle} name={name} big src={av} />;
  return (
    <div className="avedit">
      <label htmlFor="pfa" className={busy ? 'busy' : ''} title="사진 바꾸기">
        <Avatar k={handle} name={name} big src={av} />
        <span className="cam" aria-hidden>
          <svg viewBox="0 0 24 24" width="16" height="16"><path fill="currentColor" d="M9 3 7.2 5H4a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-3.2L15 3H9zm3 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>
        </span>
      </label>
      <input type="file" id="pfa" accept="image/png,image/jpeg,image/webp" hidden disabled={busy} onChange={async (e) => {
        const f = e.target.files?.[0];
        e.target.value = '';
        if (!f) return;
        setBusy(true); setErr('');
        try {
          const blob = await square(f, 400);
          const sb = browserClient()!;
          const path = `${me.id}/avatar-${Date.now()}.jpg`;
          const { error } = await sb.storage.from('media').upload(path, blob, { contentType: 'image/jpeg' });
          if (error) throw error;
          const url = sb.storage.from('media').getPublicUrl(path).data.publicUrl;
          const { error: e2 } = await sb.from('profiles').update({ avatar: url }).eq('id', me.id);
          if (e2) throw e2;
          setAv(url); resetMe();
        } catch { setErr('사진을 올리지 못했어요.'); }
        setBusy(false);
      }} />
      {err && <span className="averr">{err}</span>}
    </div>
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
