'use client';
import { useState } from 'react';
import { DEFAULT_TRY, SKILLS, tryPrompt } from '@/lib/seed';
import { AiButtons } from './RecipeParts';

export default function TrySkill({ id, initial }: { id: string; initial: string }) {
  const r = SKILLS.find((s) => s.id === id)!;
  const [t, setT] = useState(initial);
  const p = tryPrompt(r, t.trim() || DEFAULT_TRY);
  return (
    <>
      <div className="fill">
        <label htmlFor="tryq">하고 싶은 일</label>
        <input id="tryq" value={t} maxLength={120} onChange={(e) => setT(e.target.value)} placeholder="비워두면 예시 하나를 직접 보여줘요" />
      </div>
      <div style={{ marginTop: 10 }}><AiButtons p={p} ai={['claude', 'gpt']} rid={'skill-' + id} /></div>
      <details className="pd"><summary>보내는 프롬프트 보기</summary><pre className="p">{p}</pre></details>
    </>
  );
}
