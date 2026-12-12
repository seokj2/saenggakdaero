// 딸깍연구소 로고. bare: 배경 없이 글자만, mono: 한 가지 색(글자색)으로
export function Mark({ size = 32, bare, mono }: { size?: number; bare?: boolean; mono?: boolean }) {
  const s = { fill: 'none', strokeWidth: 34, strokeLinecap: 'butt' as const, strokeLinejoin: 'miter' as const };
  const a = mono ? 'currentColor' : '#fff', b = mono ? 'currentColor' : '#c6f432';
  return (
    <svg viewBox={bare ? '56 112 400 316' : '0 0 512 512'} width={size} height={bare ? Math.round(size * 0.79) : size} aria-hidden>
      {!bare && <rect width="512" height="512" fill="#16181d" />}
      <g {...s} stroke={a}><path d="M148 283H93V359H148" /><path d="M244 243H189V359H244" /></g>
      <g {...s} stroke={b}><path d="M268 193H323V376" /><path d="M364 133H419V376" /></g>
      <line x1="64" y1="414" x2="448" y2="414" stroke={mono ? 'currentColor' : '#4a505c'} strokeOpacity={mono ? 0.4 : 1} strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}
