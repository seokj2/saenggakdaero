'use client';
import Link from 'next/link';
import { useState } from 'react';
import { browserClient } from '@/lib/supabase';
import { useMe } from '@/lib/useMe';
import type { Tool } from '@/lib/seed';

export default function ToolGrid({ tools, logos }: { tools: Tool[]; logos: Record<string, string> }) {
  const me = useMe();
  const [lg, setLg] = useState(logos);
  const [msg, setMsg] = useState('');
  const up = async (id: string, f: File) => {
    const sb = browserClient(); if (!sb) return;
    if (f.size > 2 * 1024 * 1024) { setMsg('로고는 2MB 이하로 올려주세요.'); return; }
    setMsg('올리는 중…');
    const path = `logos/${id}-${Date.now()}.${(f.name.split('.').pop() || 'png').toLowerCase()}`;
    const { error } = await sb.storage.from('media').upload(path, f, { contentType: f.type });
    if (error) { setMsg('올리지 못했어요.'); return; }
    const url = sb.storage.from('media').getPublicUrl(path).data.publicUrl;
    const next = { ...lg, [id]: url };
    const { error: e2 } = await sb.from('site_settings').upsert({ key: 'logos', value: next });
    if (e2) { setMsg('저장하지 못했어요.'); return; }
    setLg(next); setMsg('');
  };
  return (
    <>
      <div className="tools">
        {tools.map((t) => (
          <div className="tcell" key={t.id}>
            <Link className="tool" href={'/tools/' + t.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {lg[t.id] && <img className="tlogo" src={lg[t.id]} alt="" />}
              <span className="tx"><b>{t.n}</b><span>{t.w}</span><span className="m"><span>{t.pay}</span></span></span>
            </Link>
            {me?.isAdmin && (
              <label className="tlup">{lg[t.id] ? '로고 바꾸기' : '로고 올리기'}
                <input type="file" hidden accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) up(t.id, f); }} />
              </label>
            )}
          </div>
        ))}
      </div>
      {msg && <p className="note">{msg}</p>}
    </>
  );
}
