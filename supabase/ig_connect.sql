-- 인스타 프로페셔널 계정 연결 (메타 로그인으로 확인된 경우에만 인증 표시)
alter table public.profiles add column if not exists insta_verified boolean not null default false;
alter table public.profiles add column if not exists ig_id text unique;

-- 본인은 인증 표시·ig_id 를 직접 못 바꿈. 인스타 아이디를 바꾸면 연결이 풀림. 서버(service_role)만 설정
create or replace function public.guard_insta() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') = 'service_role' then return new; end if;
  if new.insta is distinct from old.insta then
    new.insta_verified := false;
    new.ig_id := null;
  else
    new.insta_verified := old.insta_verified;
    new.ig_id := old.ig_id;
  end if;
  return new;
end $$;
drop trigger if exists guard_insta on public.profiles;
create trigger guard_insta before update on public.profiles for each row execute function public.guard_insta();
