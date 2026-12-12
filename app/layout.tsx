import './globals.css';
import type { Metadata } from 'next';
import Header from '@/components/Header';
import Menu from '@/components/Menu';

export const viewport = { colorScheme: 'light', themeColor: '#16181d' };
export const metadata: Metadata = {
  title: '딸깍',
  description: 'AI로 만든 결과물과 그 프롬프트를 나누는 곳. 프롬프트, 스킬 순위, 도구 연결.',
  robots: { index: false, follow: false }, // 출시 전까지 검색 수집 막기
  openGraph: { title: '딸깍', description: 'AI로 만든 결과물과 그 프롬프트를 나누는 곳', locale: 'ko_KR', type: 'website' },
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
        <Menu />
        <div className="pad">{children}</div>
        <footer className="pad">
          <div className="wrap">
            <b>딸깍</b> · Anthropic, OpenAI와 관련 없는 독립 프로젝트 · <a href="/privacy">개인정보처리방침</a>
          </div>
        </footer>
      </body>
    </html>
  );
}
