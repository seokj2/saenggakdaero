-- 인스타 DM 릴스 매칭: 분석 결과 캐시 + 요청 기록 (서버 전용, 일반 사용자 접근 없음)
create table if not exists public.ig_reels (
  reel_id text primary key,
  caption text,
  result jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.ig_dm_log (
  id bigint generated always as identity primary key,
  sender text not null,
  reel_id text,
  analyzed boolean not null default false,
  matched text,
  created_at timestamptz not null default now()
);
create index if not exists ig_dm_log_sender_time on public.ig_dm_log (sender, created_at desc);
create index if not exists ig_dm_log_time on public.ig_dm_log (created_at desc);

alter table public.ig_reels enable row level security;
alter table public.ig_dm_log enable row level security;
-- 정책 없음: 서비스 롤 키로만 읽고 씀
alter table public.ig_dm_log add column if not exists send_error text;

-- ㄸㄲ 결과물 설명 (릴스 매칭용)
create table if not exists ttkk_outcomes (id text primary key, outcome text not null, updated_at timestamptz default now());
alter table ttkk_outcomes enable row level security;
