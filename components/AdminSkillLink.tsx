'use client';
import Link from 'next/link';
import { useMe } from '@/lib/useMe';

export default function AdminSkillLink({ repo }: { repo: string }) {
  const me = useMe();
  if (!me?.isAdmin) return null;
  return <Link href={'/admin?tab=skill&r=' + encodeURIComponent(repo)} className="adm-edit">설명 고치기</Link>;
}
