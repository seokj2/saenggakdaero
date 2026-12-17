-- 스킬 자동 수집·관리자 수정 (seed 목록과 합쳐서 보여줌, 같은 저장소면 덮어씀)
create table if not exists public.skills_extra (
  id text primary key,
  r text not null unique,
  ko text not null default '',
  about text,
  use jsonb,
  need text,
  st integer not null default 0,
  sk jsonb not null default '[]',
  cat text not null default '스킬 모음집',
  kw text not null default '',
  status text not null default 'pending' check (status in ('live', 'pending', 'rejected')),
  source text,
  checks jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.skills_extra enable row level security;
