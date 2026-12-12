import { Suspense } from 'react';
import { AuthCard } from '@/components/AuthCard';
export const metadata = { title: '로그인 · 딸깍연구소' };
export default function Page() { return <Suspense><AuthCard mode="login" /></Suspense>; }
