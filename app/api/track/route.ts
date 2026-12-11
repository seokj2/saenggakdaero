import { NextResponse } from 'next/server';
import { serverClient } from '@/lib/supabase';

export async function POST(req: Request) {
  const sb = await serverClient();
  if (!sb) return NextResponse.json({ ok: false });
  const b = await req.json().catch(() => null);
  if (!b || typeof b.rid !== 'string' || !['view', 'open'].includes(b.kind) || typeof b.visitor !== 'string')
    return NextResponse.json({ ok: false }, { status: 400 });
  await sb.from('recipe_events').upsert(
    { recipe_id: b.rid.slice(0, 40), kind: b.kind, visitor: b.visitor.slice(0, 64), source: String(b.source || '').slice(0, 40) },
    { onConflict: 'recipe_id,kind,visitor', ignoreDuplicates: true },
  );
  return NextResponse.json({ ok: true });
}
