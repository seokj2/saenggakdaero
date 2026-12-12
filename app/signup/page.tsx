import { Suspense } from 'react';
import { AuthCard } from '@/components/AuthCard';
export const metadata = { title: '회원가입 · 딸깍연구소' };
export default function Page() { return <Suspense><AuthCard mode="signup" /></Suspense>; }
