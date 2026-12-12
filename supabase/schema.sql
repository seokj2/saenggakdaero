-- 딸깍 데이터베이스
-- Supabase 대시보드 > SQL Editor 에 이 파일 내용을 통째로 붙여넣고 Run 하세요.

-- 1. 프로필 (회원 1명당 1줄)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text unique not null check (handle ~ '^[a-z0-9_]{3,24}$' and handle not in ('saenggakdaero', 'admin', 'official', 'support', 'help', 'login', 'upload')),
  name text not null default '',
  bio text not null default '' check (char_length(bio) <= 80),
  skill text not null default '' check (char_length(skill) <= 40),
  insta text not null default '' check (insta ~ '^[A-Za-z0-9._]{0,30}$'),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- 2. 레시피 (프롬프트 레시피 + 스킬 소개)
create table if not exists public.recipes (
  id text primary key default substr(md5(random()::text), 1, 8),
  author uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'recipe' check (kind in ('recipe', 'skill')),
  title text not null check (char_length(title) between 1 and 60),
  prompt text not null default '' check (char_length(prompt) <= 4000),
  category text not null default '사진',
  ai text[] not null default '{gpt}',
  needs_photo boolean not null default false,
  first_is_original boolean not null default false,
  skill_id text,
  ref_link text check (ref_link is null or ref_link ~ '^https://'),
  medias jsonb not null default '[]'::jsonb check (jsonb_typeof(medias) = 'array' and jsonb_array_length(medias) <= 6),
  created_at timestamptz not null default now()
);
create index if not exists recipes_author_idx on public.recipes(author);
create index if not exists recipes_skill_idx on public.recipes(skill_id);

-- 3. 따라 해봤어요 (다른 사람이 올린 결과물)
create table if not exists public.tries (
  id bigserial primary key,
  recipe_id text not null,
  author uuid not null references public.profiles(id) on delete cascade,
  media jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists tries_recipe_idx on public.tries(recipe_id);

-- 4. 댓글
create table if not exists public.comments (
  id bigserial primary key,
  recipe_id text not null,
  author uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);
create index if not exists comments_recipe_idx on public.comments(recipe_id);

-- 5. 팔로우 (팔로우 대상은 회원 handle 또는 공식 계정 handle)
create table if not exists public.follows (
  follower uuid not null references public.profiles(id) on delete cascade,
  target text not null,
  created_at timestamptz not null default now(),
  primary key (follower, target)
);

-- 6. 크리에이터용 숫자 (본 사람, 프롬프트 연 사람)
create table if not exists public.recipe_events (
  id bigserial primary key,
  recipe_id text not null,
  kind text not null check (kind in ('view', 'open')),
  visitor text not null check (char_length(visitor) between 8 and 64),
  source text not null default '' check (char_length(source) <= 40),
  created_at timestamptz not null default now(),
  unique (recipe_id, kind, visitor)
);

-- 7. 스킬 별 수 (크론이 매일 채움) 와 하루 기록
create table if not exists public.skill_stars (
  repo text primary key,
  stars integer not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.skill_stars_daily (
  repo text not null,
  day date not null,
  stars integer not null,
  primary key (repo, day)
);

-- 8. 사이트 설정 (도구 로고, 사이트 추천 링크 등, 운영자만 수정)
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb
);

-- 운영자인지 확인하는 함수
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- 보안 규칙 (Row Level Security)
alter table public.profiles enable row level security;
alter table public.recipes enable row level security;
alter table public.tries enable row level security;
alter table public.comments enable row level security;
alter table public.follows enable row level security;
alter table public.recipe_events enable row level security;
alter table public.skill_stars enable row level security;
alter table public.skill_stars_daily enable row level security;
alter table public.site_settings enable row level security;

-- 누구나 읽기
create policy "profiles read" on public.profiles for select using (true);
create policy "recipes read" on public.recipes for select using (true);
create policy "tries read" on public.tries for select using (true);
create policy "comments read" on public.comments for select using (true);
create policy "follows read" on public.follows for select using (true);
create policy "stars read" on public.skill_stars for select using (true);
create policy "stars daily read" on public.skill_stars_daily for select using (true);
create policy "settings read" on public.site_settings for select using (true);

-- 내 것만 쓰기 (is_admin 은 본인이 못 바꿈)
create policy "profiles insert own" on public.profiles for insert with check (id = auth.uid() and is_admin = false);
create policy "profiles update own" on public.profiles for update using (id = auth.uid())
  with check (id = auth.uid() and is_admin = (select p.is_admin from public.profiles p where p.id = auth.uid()));
create policy "recipes write own" on public.recipes for all using (author = auth.uid()) with check (author = auth.uid());
create policy "tries write own" on public.tries for all using (author = auth.uid()) with check (author = auth.uid());
create policy "comments write own" on public.comments for all using (author = auth.uid()) with check (author = auth.uid());
create policy "follows write own" on public.follows for all using (follower = auth.uid()) with check (follower = auth.uid());
create policy "recipes admin delete" on public.recipes for delete using (public.is_admin());
create policy "comments admin delete" on public.comments for delete using (public.is_admin());
create policy "tries admin delete" on public.tries for delete using (public.is_admin());
create policy "settings admin" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- 숫자 기록: 아무나 남길 수 있고, 읽기는 레시피 주인(공식 레시피는 운영자)만
create policy "events read owner" on public.recipe_events for select using (
  exists (select 1 from public.recipes r where r.id = recipe_id and r.author = auth.uid())
  or (public.is_admin() and not exists (select 1 from public.recipes r where r.id = recipe_id))
);

-- 결과물 파일 저장소 (공개 읽기, 회원은 자기 폴더에만 올리기, 운영자는 logos 폴더)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 33554432, array['image/png','image/jpeg','image/webp','image/gif','image/svg+xml','video/mp4','video/webm'])
on conflict (id) do update set allowed_mime_types = excluded.allowed_mime_types, file_size_limit = excluded.file_size_limit;

create policy "media read" on storage.objects for select using (bucket_id = 'media');
create policy "media upload own" on storage.objects for insert to authenticated with check (
  bucket_id = 'media' and (
    ((storage.foldername(name))[1] = auth.uid()::text and lower(storage.extension(name)) in ('png','jpg','jpeg','webp','gif','mp4','webm'))
    or ((storage.foldername(name))[1] = 'logos' and public.is_admin())
  )
);
create policy "media delete own" on storage.objects for delete to authenticated using (
  bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text
);

-- 9. 수정 프롬프트 표 ("이럴 때 → 이렇게 보내세요")
alter table public.recipes add column if not exists fixes jsonb not null default '[]'::jsonb;

-- 10. 신고 (운영자만 읽음)
create table if not exists public.reports (
  id bigserial primary key,
  target text not null check (char_length(target) <= 60),
  reason text not null check (char_length(reason) between 1 and 300),
  reporter uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
create policy "reports insert own" on public.reports for insert with check (reporter = auth.uid());
create policy "reports admin read" on public.reports for select using (public.is_admin());

-- API 접근 권한 (실제 읽기/쓰기 범위는 위의 RLS 정책이 정해요)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;

-- 11. 프로필 사진 (사이트 저장소 주소만)
alter table public.profiles add column if not exists avatar text check (avatar is null or (avatar ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/media/' and char_length(avatar) <= 300));

-- 12. 공개 딸깍 수 (레시피별로 AI에서 연 사람 수만 공개, 자세한 기록은 계속 주인만)
create or replace function public.open_counts() returns table(recipe_id text, n bigint)
language sql stable security definer set search_path = public as $$
  select recipe_id, count(*) from public.recipe_events where kind = 'open' group by recipe_id
$$;
grant execute on function public.open_counts() to anon, authenticated;

-- 13. 지금 뜨는 레시피 (최근 몇 시간 동안 딸깍 수)
create or replace function public.hot_opens(hours int default 24) returns table(recipe_id text, n bigint)
language sql stable security definer set search_path = public as $$
  select recipe_id, count(*) from public.recipe_events
  where kind = 'open' and created_at > now() - make_interval(hours => least(greatest(hours, 1), 168))
  group by recipe_id order by 2 desc limit 20
$$;
grant execute on function public.hot_opens(int) to anon, authenticated;
-- 14. 인스타 계정 인증 (DM 인증코드)
alter table public.profiles add column if not exists insta_verified boolean not null default false;

create table if not exists public.insta_verifications (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  insta text not null check (insta ~ '^[A-Za-z0-9._]{1,30}$'),
  code text not null default ('DDK-' || upper(substr(md5(random()::text), 1, 4))),
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
alter table public.insta_verifications enable row level security;
drop policy if exists "insta verify read own or admin" on public.insta_verifications;
create policy "insta verify read own or admin" on public.insta_verifications for select using (user_id = auth.uid() or public.is_admin());

-- 본인은 insta_verified 를 직접 못 바꾸고, 인스타 아이디를 바꾸면 인증이 풀려요
create or replace function public.guard_insta() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.insta is distinct from old.insta then
    new.insta_verified := false;
  elsif not public.is_admin() and coalesce(current_setting('app.insta_ok', true), '') <> '1' then
    new.insta_verified := old.insta_verified;
  end if;
  return new;
end $$;
drop trigger if exists guard_insta on public.profiles;
create trigger guard_insta before update on public.profiles for each row execute function public.guard_insta();

-- 인증 요청: 내 프로필의 인스타 아이디로 코드를 새로 받아요
create or replace function public.request_insta_verify() returns table(code text, insta text, status text)
language plpgsql security definer set search_path = public as $$
declare ig text;
begin
  select p.insta into ig from public.profiles p where p.id = auth.uid();
  if ig is null or ig = '' then raise exception 'no_insta'; end if;
  insert into public.insta_verifications(user_id, insta) values (auth.uid(), ig)
  on conflict (user_id) do update set insta = excluded.insta,
    code = 'DDK-' || upper(substr(md5(random()::text), 1, 4)), status = 'pending', created_at = now(), decided_at = null;
  return query select v.code, v.insta, v.status from public.insta_verifications v where v.user_id = auth.uid();
end $$;

-- 운영자 결정: 인증 또는 거절
create or replace function public.decide_insta_verify(target uuid, ok boolean) returns void
language plpgsql security definer set search_path = public as $$
declare ig text;
begin
  if not public.is_admin() then raise exception 'not_admin'; end if;
  update public.insta_verifications set status = case when ok then 'verified' else 'rejected' end, decided_at = now()
  where user_id = target returning insta into ig;
  if ok then
    perform set_config('app.insta_ok', '1', true);
    update public.profiles set insta_verified = true where id = target and insta = ig;
  end if;
end $$;

grant select on public.insta_verifications to authenticated;
grant execute on function public.request_insta_verify() to authenticated;
grant execute on function public.decide_insta_verify(uuid, boolean) to authenticated;
