'use client';
// 관리자: 릴스 → 따라 하기 프롬프트 자동 검증 결과
import { useEffect, useState } from 'react';
import { claudeUrl } from '@/lib/seed';

type Round = { n: number; prompt: string; talk: { who: 'ai' | 'user'; text: string }[]; score: number; problems: string[]; good: string[] };
type Step = { stage: 'talk' | 'judge'; prompt: string; talk: Round['talk'] };
type Verify = { env?: 'chat' | 'code'; facts?: string; human?: { score: number; note: string }; rounds: Round[]; best?: number; status: string; error?: string; step?: Step };
type Deep = { kind?: string; goal?: string; result?: string; tools?: { name: string; paid?: string }[]; gaps?: string[]; creator?: string };
type Row = { id: string; at: string; sent: number; summary: string; deep: Deep | null; verify: Verify | null };

const PASS = 85;

/** 클립보드 복사: 권한이 막혀도 예전 방식으로 한 번 더 시도 */
async function copyText(s: string) {
  try { await navigator.clipboard.writeText(s); return true; } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = s; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

function CopyBtn({ text }: { text: string }) {
  const [s, setS] = useState('');
  return <button onClick={async () => { setS((await copyText(text)) ? '복사됨' : '복사 실패: 상자 안을 눌러 Ctrl+A, Ctrl+C'); setTimeout(() => setS(''), 2500); }}>{s || '복사'}</button>;
}
const post = (b: object) => fetch('/api/admin/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((x) => x.json()).catch(() => null);

/** 지금 하고 있는 일 */
const nowDoing = (v: Verify | null) => {
  if (!v || (!v.facts && !v.step)) return '사실 확인';
  if (!v.step) return '프롬프트 쓰기';
  if (v.step.stage === 'judge') return '평가하기';
  return `대화 ${v.step.talk.filter((m) => m.who === 'ai').length + 1}턴째`;
};

function Talk({ talk }: { talk: Round['talk'] }) {
  return <>{talk.map((m, i) => <div key={i} className={'vft ' + m.who}><b>{m.who === 'ai' ? 'Claude' : '사용자 (시뮬레이션)'}</b><p>{m.text}</p></div>)}</>;
}

function RoundView({ x, best, open }: { x: Round; best: boolean; open: boolean }) {
  return (
    <details className="vfr" open={open}>
      <summary><b>{x.n}번째</b> <span className={x.score >= PASS ? 'ok' : 'bad'}>{x.score}점</span>{best && <span className="vftag">최고</span>}</summary>
      <h4>프롬프트 <span className="sub">{x.prompt.length.toLocaleString()}자</span></h4>
      <pre className="vfp">{x.prompt}</pre>
      <div className="vfbar">
        <CopyBtn text={x.prompt} />
      </div>
      <h4>돌려본 대화</h4>
      <Talk talk={x.talk} />
      {x.problems.length > 0 && <><h4>평가: 고칠 점</h4><ul>{x.problems.map((p, k) => <li key={k}>{p}</li>)}</ul></>}
      {x.good.length > 0 && <><h4>평가: 잘된 점</h4><ul>{x.good.map((p, k) => <li key={k}>{p}</li>)}</ul></>}
    </details>
  );
}

function Item({ r: r0 }: { r: Row }) {
  const [r, setR] = useState(r0);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const v = r.verify;
  const best = v?.rounds.length ? v.rounds.reduce((a, b) => (b.score >= a.score ? b : a)) : null;
  // 한 단계 진행하고 화면 갱신. auto 면 끝날 때까지
  const step = async (auto: boolean) => {
    setBusy(true); setOpen(true); setMsg('');
    for (let i = 0; i < (auto ? 40 : 1); i++) {
      const j = await post({ id: r.id });
      if (!j?.ok) { setMsg('실패: ' + (j?.error || '서버')); break; }
      setR((o) => ({ ...o, verify: j.verify }));
      if (j.done) break;
    }
    setBusy(false);
  };
  const reset = async (env: 'chat' | 'code') => { setBusy(true); await post({ id: r.id, reset: true, env }); setR((o) => ({ ...o, verify: { env, rounds: [], status: 'running' } })); setBusy(false); };
  const done = v?.status === 'done';
  return (
    <li>
      <div className="meta"><span>{r.at.slice(5, 16).replace('T', ' ')}</span>{v?.env === 'code' && <span>Claude Code용</span>}{v?.human && <span>직접 테스트 {v.human.score}점</span>}<span>{r.deep?.kind?.split('(')[0] || '분석 없음'}</span>{r.sent > 1 && <span>{r.sent}번 받음</span>}{r.deep?.creator && <span>{r.deep.creator}</span>}</div>
      <p className={'dmres ' + (!best ? '' : best.score >= PASS ? 'ok' : 'bad')}>{best ? `최고 ${best.score}점 · ${v!.rounds.map((x) => x.score).join(' → ')}${done ? '' : ''}` : '아직 안 돌림'}</p>
      <p className="vfsum">{r.summary}</p>
      <div className="vfbar">
        {r.deep && !done && <button onClick={() => step(false)} disabled={busy}>{busy ? nowDoing(v) + ' 중' : '다음 단계: ' + nowDoing(v)}</button>}
        {r.deep && !done && <button onClick={() => step(true)} disabled={busy}>끝까지</button>}
        {v && <button onClick={() => setOpen(!open)} aria-expanded={open}>{open ? '접기' : '과정 보기'}</button>}
        {!v?.rounds.length && !v?.step && <span className="vfenv">쓰는 곳 <button aria-pressed={v?.env !== 'code'} onClick={() => reset('chat')} disabled={busy}>Claude 채팅</button><button aria-pressed={v?.env === 'code'} onClick={() => reset('code')} disabled={busy}>Claude Code</button></span>}
        {v?.step && <button onClick={async () => { setBusy(true); await post({ id: r.id, redo: true }); setR((o) => ({ ...o, verify: o.verify ? { ...o.verify, step: undefined } : o.verify })); setBusy(false); }} disabled={busy}>프롬프트 다시 쓰기</button>}
        {(!!v?.rounds.length || !!v?.facts) && <button onClick={() => reset(v!.env || 'chat')} disabled={busy}>처음부터</button>}
        {msg && <span className="sub">{msg}</span>}
      </div>
      {open && (
        <div className="vf">
          <div className="two">
            <div><b>릴스가 하려는 것</b><p>{r.deep?.goal}</p></div>
            <div><b>필요한 도구</b><p>{(r.deep?.tools || []).map((t) => `${t.name}${t.paid && t.paid !== '모름' ? ` (${t.paid})` : ''}`).join(', ') || '없음'}</p></div>
          </div>
          {v?.facts && <details className="vfr"><summary><b>확인된 사실</b> <span className="sub">웹 검색</span></summary><p className="vfp">{v.facts}</p></details>}
          {(v?.rounds || []).map((x) => <RoundView key={x.n} x={x} best={x === best} open={false} />)}
          {(v?.step || busy) && !done && (
            <div className="vfr now">
              <p><b>{(v?.rounds.length || 0) + 1}번째</b> <span className="sub">{busy ? '지금 ' + nowDoing(v) + ' 중' : '다음: ' + nowDoing(v)}</span></p>
              {v?.step && <><h4>프롬프트 <span className="sub">{v.step.prompt.length.toLocaleString()}자</span></h4><pre className="vfp">{v.step.prompt}</pre>
              <div className="vfbar"><CopyBtn text={v.step.prompt} />{v.env !== 'code' && <a className="btn" href={claudeUrl(v.step.prompt)} target="_blank" rel="noopener">Claude에서 열기</a>}</div>
              {v.step.talk.length > 0 && <><h4>돌려본 대화</h4><Talk talk={v.step.talk} /></>}</>}
            </div>
          )}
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
        {rows === null ? <p className="empty">불러오는 중</p> : rows.length ? <ul className="dmlog">{rows.map((r) => <Item key={r.id} r={r} />)}</ul> : <p className="empty">받은 릴스가 없어요</p>}
      </div>
    </section>
  );
}
