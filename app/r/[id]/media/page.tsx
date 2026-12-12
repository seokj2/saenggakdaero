'use client';
import Link from 'next/link';
import { use, useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { useMe } from '@/lib/useMe';
import { MEDIA_OK, uploadFile } from '@/components/RecipeParts';
import type { Media } from '@/lib/seed';

export default function MediaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const me = useMe();
  const [r, setR] = useState<{ title: string; author: string; medias: Media[] } | null>(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (me === null) { location.href = '/login?next=' + encodeURIComponent(`/r/${id}/media`); return; }
    if (!me) return;
    browserClient()?.from('recipes').select('title,author,medias').eq('id', id).maybeSingle().then(({ data }) => setR(data as typeof r));
  }, [me, id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (me === undefined || (me && !r && !msg)) return <div className="wrap"><p className="empty">불러오는 중…</p></div>;
  if (!r || !me || r.author !== me.id) return <div className="wrap"><p className="empty">내가 올린 Prompt에만 결과물을 올릴 수 있어요.</p></div>;
  const add = async (fs: FileList | null) => {
    const list = [...(fs || [])].slice(0, 6 - r.medias.length);
    if (!list.length) return;
    for (const f of list) {
      if (!MEDIA_OK.test(f.type)) { setMsg('사진(png, jpg, webp, gif)이나 영상(mp4, webm)만 올릴 수 있어요.'); return; }
      if (f.size > 32 * 1024 * 1024) { setMsg('파일마다 32MB 이하로 올려주세요.'); return; }
    }
    setBusy(true);
    try {
      const next = [...r.medias];
      for (let i = 0; i < list.length; i++) {
        setMsg(`올리는 중… (${i + 1}/${list.length})`);
        next.push({ src: await uploadFile(me.id, list[i]), video: list[i].type.startsWith('video') });
      }
      const { error } = await browserClient()!.from('recipes').update({ medias: next }).eq('id', id).eq('author', me.id);
      if (error) throw error;
      setR({ ...r, medias: next }); setMsg('올렸어요.');
    } catch { setMsg('올리지 못했어요. 다시 시도해 주세요.'); }
    setBusy(false);
  };
  const remove = async (k: number) => {
    const next = r.medias.filter((_, i) => i !== k);
    await browserClient()!.from('recipes').update({ medias: next }).eq('id', id).eq('author', me.id);
    setR({ ...r, medias: next });
  };
  return (
    <div className="wrap cols" style={{ gridTemplateColumns: 'minmax(0,1fr)' }}>
      <div className="col"><section className="mod dt"><div className="b">
        <div className="crumb"><Link href={'/r/' + id}>{r.title}</Link> › 결과물</div>
        <h1>결과물 올리기</h1>
        <div className="sh">
          <label className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!busy) add(e.dataTransfer.files); }}>
            <input type="file" multiple hidden disabled={busy || r.medias.length >= 6} accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
            {r.medias.length >= 6 ? '최대 6개까지 올릴 수 있어요' : '눌러서 고르거나 여기로 끌어다 놓으세요'}
          </label>
          {!!r.medias.length && (
            <div className="pv" style={{ marginTop: 10, justifyContent: 'flex-start' }}>
              {r.medias.map((m, k) => (
                <span key={k} style={{ display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {m.video ? <video src={m.src} muted /> : <img src={m.src} alt="" />}
                  <button type="button" onClick={() => remove(k)}>빼기</button>
                </span>
              ))}
            </div>
          )}
          <p className="msg">{msg}</p>
          <div className="acts"><Link className="btn" href={'/r/' + id}>Prompt 보기</Link></div>
        </div>
      </div></section></div>
    </div>
  );
}
