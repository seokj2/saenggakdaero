import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { OFFICIAL } from '@/lib/seed';

// 본 사람·연 사람 기록. 데이터베이스에는 이 서버만 쓸 수 있어요.
export async function POST(req: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ ok: false });
  const b = await req.json().catch(() => null);
  if (!b || typeof b.rid !== 'string' || !/^[a-z0-9-]{2,40}$/.test(b.rid) || !['view', 'open'].includes(b.kind)
    || typeof b.visitor !== 'string' || !/^[a-z0-9-]{8,64}$/.test(b.visitor))
    return NextResponse.json({ ok: false }, { status: 400 });
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const known = OFFICIAL.some((r) => r.id === b.rid) || /^(skill|tool)-/.test(b.rid)
    || !!(await sb.from('recipes').select('id').eq('id', b.rid).maybeSingle()).data;
  if (!known) return NextResponse.json({ ok: false }, { status: 404 });
  await sb.from('recipe_events').upsert(
    { recipe_id: b.rid, kind: b.kind, visitor: b.visitor, source: String(b.source || '').replace(/[^\w.-]/g, '').slice(0, 40) },
    { onConflict: 'recipe_id,kind,visitor', ignoreDuplicates: true },
  );
  return NextResponse.json({ ok: true });
}
