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
