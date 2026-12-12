export function Mark({ size = 32 }: { size?: number }) {
  const s = { fill: 'none', strokeWidth: 34, strokeLinecap: 'butt' as const, strokeLinejoin: 'miter' as const };
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} aria-hidden>
      <rect width="512" height="512" fill="#16181d" />
      <g {...s} stroke="#fff"><path d="M148 283H93V359H148" /><path d="M244 243H189V359H244" /></g>
      <g {...s} stroke="#c6f432"><path d="M268 193H323V376" /><path d="M364 133H419V376" /></g>
      <line x1="64" y1="414" x2="448" y2="414" stroke="#4a505c" strokeWidth="10" strokeLinecap="round" />
    </svg>
  );
}
