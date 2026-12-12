export const hue = (k: string) => [...k].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
const STORE = (process.env.NEXT_PUBLIC_SUPABASE_URL || '') + '/storage/v1/object/public/media/';
export const okAvatar = (u?: string | null): u is string => !!u && !!STORE && u.startsWith(STORE) && !/["'<>\s]/.test(u);
export function Avatar({ k, name, big, src }: { k: string; name: string; big?: boolean; src?: string | null }) {
  if (okAvatar(src)) return <img className={'av' + (big ? ' big' : '')} src={src} alt="" />;
  return <span className={'av' + (big ? ' big' : '')} style={{ ['--h' as string]: hue(k) }}>{(name || '?')[0]}</span>;
}
