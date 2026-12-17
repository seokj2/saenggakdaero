'use client';
// 관리자: 릴스 → 따라 하기 프롬프트 자동 검증 결과
import { useEffect, useState } from 'react';
import { claudeUrl } from '@/lib/seed';

type Round = { n: number; prompt: string; talk: { who: 'ai' | 'user'; text: string }[]; score: number; problems: string[]; good: string[] };
type Verify = { rounds: Round[]; best?: number; status: string; error?: string };
type Deep = { kind?: string; goal?: string; result?: string; tools?: { name: string; paid?: string }[]; gaps?: string[]; creator?: string };
type Row = { id: string; at: string; sent: number; summary: string; deep: Deep | null; verify: Verify | null };

const PASS = 85;

function Item({ r, reload }: { r: Row; reload: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const v = r.verify;
  const best = v?.rounds.length ? v.rounds.reduce((a, b) => (b.score >= a.score ? b : a)) : null;
  const run = async () => {
    const NAME: Record<string, string> = { write: '프롬프트 쓰는 중', talk: '대화해보는 중', judge: '평가하는 중' };
    let failed = false;
    for (let i = 0; i < 40; i++) {
      const j = await fetch('/api/admin/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: r.id }) }).then((x) => x.json()).catch(() => null);
      if (!j?.ok || j.done) { if (!j?.ok) { failed = true; setBusy('실패: ' + (j?.error || '서버')); } break; }
      const n = j.verify.rounds.length + (j.verify.step ? 1 : 0);
      const next = j.verify.step ? (j.verify.step.stage === 'talk' ? 'talk' : 'judge') : 'write';
      setBusy(`${n}번째 · ${NAME[next]}`);
      if (j.stage === 'judge') reload();
    }
    if (!failed) setBusy('');
    setBusy('');
    reload();
  };
  const tone = !best ? '' : best.score >= PASS ? 'ok' : 'bad';
  return (
    <li>
      <div className="meta"><span>{r.at.slice(5, 16).replace('T', ' ')}</span><span>{r.deep?.kind?.split('(')[0] || '분석 없음'}</span>{r.sent > 1 && <span>{r.sent}번 받음</span>}{r.deep?.creator && <span>{r.deep.creator}</span>}</div>
      <p className={'dmres ' + tone}>{best ? `${best.score}점 · ${v!.rounds.length}번 고침${v!.status === 'done' ? '' : ' · 진행 중'}` : '아직 안 돌림'}</p>
      <p className="vfsum">{r.summary}</p>
      <div className="vfbar">
        {r.deep && v?.status !== 'done' && <button onClick={run} disabled={!!busy}>{busy || (v ? '이어서 돌리기' : '돌리기')}</button>}
        {best && <button onClick={() => setOpen(!open)} aria-expanded={open}>{open ? '접기' : '결과 보기'}</button>}
      </div>
      {open && best && (
        <div className="vf">
          <div className="two">
            <div><b>릴스가 하려는 것</b><p>{r.deep?.goal}</p></div>
            <div><b>필요한 도구</b><p>{(r.deep?.tools || []).map((t) => `${t.name}${t.paid && t.paid !== '모름' ? ` (${t.paid})` : ''}`).join(', ') || '없음'}</p></div>
          </div>
          {best.problems.length > 0 && <><h4>남은 지적</h4><ul>{best.problems.map((p, i) => <li key={i}>{p}</li>)}</ul></>}
          <h4>프롬프트 <span className="sub">{best.prompt.length.toLocaleString()}자 · {best.n}번째 버전</span></h4>
          <pre className="vfp">{best.prompt}</pre>
          <div className="vfbar">
            <button onClick={() => navigator.clipboard?.writeText(best.prompt)}>복사</button>
            <a className="btn" href={claudeUrl(best.prompt)} target="_blank" rel="noopener">Claude에서 열기</a>
          </div>
          <details><summary>돌려본 대화</summary>
            {best.talk.map((t, i) => <div key={i} className={'vft ' + t.who}><b>{t.who === 'ai' ? 'Claude' : '사용자'}</b><p>{t.text}</p></div>)}
          </details>
          <details><summary>점수 변화</summary><p className="sub">{v!.rounds.map((x) => x.score).join(' → ')}</p></details>
        </div>
      )}
    </li>
  );
}

export default function AdminVerify() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const load = () => fetch('/api/admin/verify').then((r) => r.json()).then((j) => setRows(j.rows || [])).catch(() => setRows([]));
  useEffect(() => { load(); }, []);
  return (
    <section className="mod">
      <div className="t"><h2>릴스 검증</h2><button onClick={load}>새로고침</button></div>
      <div className="b">
        {rows === null ? <p className="empty">불러오는 중</p> : rows.length ? <ul className="dmlog">{rows.map((r) => <Item key={r.id} r={r} reload={load} />)}</ul> : <p className="empty">받은 릴스가 없어요</p>}
      </div>
    </section>
  );
}
