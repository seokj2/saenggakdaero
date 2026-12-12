// 딸깍 로고: ㄸ(=tt) + KK 성장 그래프. bare: 배경 없이, mono: 글자색 한 가지
export function Mark({ size = 32, bare, mono }: { size?: number; bare?: boolean; mono?: boolean }) {
  const s = { fill: 'none', strokeWidth: 34, strokeLinecap: 'butt' as const, strokeLinejoin: 'miter' as const };
  const a = mono ? 'currentColor' : '#fff', b = mono ? 'currentColor' : '#c6f432';
  return (
    <svg viewBox={bare ? '56 96 400 336' : '0 0 512 512'} width={size} height={bare ? Math.round(size * 0.84) : size} aria-hidden>
      {!bare && <rect width="512" height="512" fill="#16181d" />}
      <g {...s} stroke={a}><path d="M148 283H93V359H148" /><path d="M93 283V244" /><path d="M244 243H189V359H244" /><path d="M189 243V204" /></g>
      <g {...s} stroke={b}><path d="M285 176V376M338 176L289 276L340 376" /><path d="M381 116V376M434 116L385 246L436 376" /></g>
      <line x1="64" y1="414" x2="448" y2="414" stroke={mono ? 'currentColor' : '#4a505c'} strokeOpacity={mono ? 0.4 : 1} strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}
