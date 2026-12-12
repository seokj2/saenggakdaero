'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [['/', '프롬프트 ㄸㄲ'], ['/skills', '스킬순위'], ['/tools', '도구 연결'], ['/creators', '크리에이터']] as const;
const HIDE = ['/login', '/signup', '/welcome', '/oauth', '/studio'];

export default function Menu() {
  const path = usePathname() || '/';
  if (HIDE.some((p) => path === p || path.startsWith(p + '/'))) return null;
  return (
    <div className="menu pad">
      <nav className="wrap">
        {LINKS.map(([href, label]) => {
          const on = href === '/' ? path === '/' || path.startsWith('/r/') : path.startsWith(href);
          return <Link key={href} href={href} className={on ? 'on' : ''}>{label}</Link>;
        })}
      </nav>
    </div>
  );
}
