// 서버 전용: 서비스 키로 RLS 없이 DB 접근
import { createClient } from '@supabase/supabase-js';

export function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}
