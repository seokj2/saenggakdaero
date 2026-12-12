'use client';
import Link from 'next/link';
import { useMe } from '@/lib/useMe';

export default function LoginBox() {
  const me = useMe();
  if (me === undefined) return null;
  return (
    <section className="mod login">
      <div className="b">
        {me ? (
          <>
            <p>레시피를 올리고 팔로워를 모아보세요.</p>
            <Link className="btn" href="/upload" style={{ width: '100%', justifyContent: 'center' }}>올리기</Link>
            <div className="s"><Link href={me.handle ? '/u/' + me.handle : '/welcome'}>내 페이지</Link>{me.isAdmin && <Link href="/admin">관리</Link>}<Link href="/logout">로그아웃</Link></div>
          </>
        ) : (
          <>
            <p>로그인하고 레시피를 올려보세요.</p>
            <Link className="btn" href="/login" style={{ width: '100%', justifyContent: 'center' }}>딸깍 로그인</Link>
          </>
        )}
      </div>
    </section>
  );
}
