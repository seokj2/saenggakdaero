import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import Header from '@/components/Header';

export const metadata: Metadata = {
  title: '딸깍연구소',
  description: 'AI로 만든 결과물과 그 프롬프트를 나누는 곳. 프롬프트 레시피, 스킬 순위, 도구 연결.',
  openGraph: { title: '딸깍연구소', description: 'AI로 만든 결과물과 그 프롬프트를 나누는 곳', locale: 'ko_KR', type: 'website' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&family=Nanum+Gothic+Coding:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <Header />
        <div className="menu pad">
          <nav className="wrap">
            <Link href="/">레시피</Link>
            <Link href="/skills">스킬순위</Link>
            <Link href="/tools">도구 연결</Link>
            <Link href="/creators">크리에이터</Link>
          </nav>
        </div>
        <div className="pad">{children}</div>
        <footer className="pad">
          <div className="wrap">
            <b>딸깍연구소</b> · Anthropic, OpenAI와 관련 없는 독립 프로젝트
          </div>
        </footer>
      </body>
    </html>
  );
}
