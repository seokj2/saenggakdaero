'use client';
import { useEffect, useState } from 'react';
import { DEFAULT_TRY, tryPrompt, tryPromptWith, type Skill } from '@/lib/seed';
import { AiButtons } from './RecipeParts';

type F = { name: string; text: string };

export default function TrySkill({ r, initial }: { r: Skill; initial: string }) {
  const [t, setT] = useState(initial);
  const [skill, setSkill] = useState(r.sk[0]?.[0] || '');
  const [files, setFiles] = useState<Record<string, F[]>>({});
  useEffect(() => {
    if (!skill || files[skill]) return;
    fetch(`/api/skill-md?id=${encodeURIComponent(r.id)}&skill=${encodeURIComponent(skill)}`)
      .then((x) => x.json()).then((j) => setFiles((f) => ({ ...f, [skill]: j.files || [] }))).catch(() => setFiles((f) => ({ ...f, [skill]: [] })));
  }, [r.id, skill, files]);
  const got = files[skill];
  const task = t.trim() || DEFAULT_TRY;
  const p = got?.length ? tryPromptWith(r, skill, task, got) : tryPrompt(r, task);
  return (
    <>
      {r.sk.length > 1 && (
        <div className="fill">
          <label htmlFor="trysk">스킬</label>
          <select id="trysk" value={skill} onChange={(e) => setSkill(e.target.value)}>
            {r.sk.map(([n, d]) => <option key={n} value={n}>{n} · {d}</option>)}
          </select>
        </div>
      )}
      <div className="fill">
        <label htmlFor="tryq">하고 싶은 일</label>
        <input id="tryq" value={t} maxLength={120} onChange={(e) => setT(e.target.value)} placeholder="비워두면 예시 하나를 직접 보여줘요" />
      </div>
      <div style={{ marginTop: 10 }}><AiButtons p={p} ai={['claude', 'gpt']} rid={'skill-' + r.id} /></div>
      <details className="pd"><summary>보내는 프롬프트 보기</summary><pre className="p">{p}</pre></details>
    </>
  );
}
