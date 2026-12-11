export const hue = (k: string) => [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
export function Avatar({ k, name, big }: { k: string; name: string; big?: boolean }) {
  return <span className={'av' + (big ? ' big' : '')} style={{ ['--h' as string]: hue(k) }}>{(name || '?')[0]}</span>;
}
