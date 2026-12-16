import type { MetadataRoute } from 'next';

// 출시 전까지 검색엔진 수집 막기. 메타(인스타·페북) 링크 확인 봇만 허용. 출시할 때 disallow를 지우세요.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: ['facebookexternalhit', 'Facebot', 'meta-externalagent'], allow: '/' },
      { userAgent: '*', disallow: '/' },
    ],
  };
}
