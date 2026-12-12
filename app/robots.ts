import type { MetadataRoute } from 'next';

// 출시 전까지 검색엔진 수집 막기. 출시할 때 disallow를 지우세요.
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', disallow: '/' }] };
}
