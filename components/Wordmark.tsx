// TTALKKAK 글씨 로고: 로고와 같은 각진 획, 오른쪽으로 갈수록 높아지는 계단(성장), TT·KK 라임
const SW = 18, H = SW / 2, B = 150, GW = 58, GAP = 14;
const HEIGHTS = [70, 76, 82, 88, 94, 100, 106, 112];
const WORD = 'TTALKKAK';
const LIME = [true, true, false, false, true, true, false, false];
const glyph: Record<string, (x: number, h: number) => string> = {
  T: (x, h) => `M${x} ${B - h + H}H${x + GW}M${x + GW / 2} ${B - h + H}V${B}`,
  A: (x, h) => `M${x + H} ${B}V${B - h + H}H${x + GW - H}V${B}M${x + H} ${B - h * 0.45}H${x + GW - H}`,
  L: (x, h) => `M${x + H} ${B - h}V${B - H}H${x + GW}`,
  K: (x, h) => `M${x + H} ${B - h}V${B}M${x + GW} ${B - h}L${x + H + 3} ${B - h / 2}L${x + GW + 2} ${B}`,
};
const END = 20 + WORD.length * (GW + GAP) - GAP;

export function Wordmark({ height = 26, mono }: { height?: number; mono?: boolean }) {
  const vb = `14 30 ${END - 8} 150`;
  const w = Math.round((height * (END - 8)) / 150);
  let x = 20;
  const paths = [...WORD].map((c, i) => {
    const d = glyph[c](x, HEIGHTS[i]);
    x += GW + GAP;
    return <path key={i} d={d} stroke={mono ? 'currentColor' : LIME[i] ? '#c6f432' : '#fff'} />;
  });
  return (
    <svg className="wm" viewBox={vb} width={w} height={height} aria-hidden>
      <g fill="none" strokeWidth={SW} strokeLinecap="butt" strokeLinejoin="miter">{paths}</g>
      <line x1="20" y1={B + 20} x2={END} y2={B + 20} stroke={mono ? 'currentColor' : '#4a505c'} strokeOpacity={mono ? 0.4 : 1} strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}
