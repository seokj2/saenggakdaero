import Link from 'next/link';
export default function NotFound() {
  return <div className="wrap"><p className="empty">찾는 페이지가 없어요. <Link href="/">홈으로</Link></p></div>;
}
