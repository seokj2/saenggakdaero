import { serverClient } from './supabase';

/** 로그인한 사람이 관리자인지 (서버 전용) */
export async function isAdmin() {
  const sb = await serverClient();
  const { data } = sb ? await sb.auth.getUser() : { data: { user: null } };
  if (!sb || !data.user) return false;
  const { data: p } = await sb.from('profiles').select('is_admin').eq('id', data.user.id).maybeSingle();
  return !!p?.is_admin;
}
