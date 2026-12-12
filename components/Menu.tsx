'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const HIDE = ['/login', '/signup', '/welcome', '/oauth', '/studio'];

export default function Menu() {
  const path = usePathname() || '/';
  if (HIDE.some((p) => path === p || path.startsWith(p + '/'))) return null;
  return (
    <div className="menu pad">
      <nav className="wrap">
        <Link href="/">프롬프트 ㄸㄲ</Link>
        <Link href="/skills">스킬순위</Link>
        <Link href="/tools">도구 연결</Link>
        <Link href="/creators">크리에이터</Link>
      </nav>
    </div>
  );
}
