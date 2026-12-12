# 딸깍연구소

AI로 만든 결과물과 그 프롬프트를 나누는 사이트예요.

- 프롬프트 레시피: 결과 사진·영상, 빈칸 채우는 프롬프트, ChatGPT·Claude에서 바로 열기
- 스킬 소개: GitHub 스킬 소개 영상, 설치 없이 바로 써보기
- 스킬 순위: GitHub 별 수 기준, 하루 한 번 자동 갱신, 급상승
- 도구 연결: Figma, Notion, Gmail 등 Claude·ChatGPT 연결 안내
- 회원: 카카오·구글 로그인, 프로필, 팔로우, 댓글, 따라 해봤어요
- 크리에이터 숫자: 본 사람, 프롬프트 연 사람, 따라 한 결과 (레시피 주인만 보임)

구성: Next.js (사이트) + Supabase (회원, 데이터, 파일) + Vercel (배포, 하루 한 번 크론)

---

## 처음 띄우기 (순서대로)

### 1. Supabase 프로젝트 만들기

1. https://supabase.com 에 가입하고 **New project**를 만들어요. 지역은 **Northeast Asia (Seoul)**.
2. 왼쪽 **SQL Editor** → **New query**에 `supabase/schema.sql` 내용을 통째로 붙여넣고 **Run**.
3. **Project Settings → API**에서 아래 세 개를 복사해 둬요.
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - anon public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - service_role key → `SUPABASE_SERVICE_ROLE_KEY` (절대 공개 금지)

### 2. 카카오 로그인

1. https://developers.kakao.com → 내 애플리케이션 → **애플리케이션 추가**.
2. **앱 키**에서 REST API 키를 복사해요.
3. **카카오 로그인 → 활성화 ON**, **Redirect URI**에 Supabase의 콜백 주소를 넣어요.
   `https://<프로젝트ID>.supabase.co/auth/v1/callback`
4. **카카오 로그인 → 보안**에서 Client Secret을 만들고 **활성화**.
5. **동의항목**에서 닉네임, 프로필 사진을 켜요. 이메일은 비즈 앱 전환 전에는 못 받으니 꺼두세요.
6. Supabase **Authentication → Providers → Kakao**를 켜고 REST API 키, Client Secret을 넣어요.

### 3. 구글 로그인

1. https://console.cloud.google.com → API 및 서비스 → **OAuth 동의 화면** 설정 (외부, 앱 이름 "딸깍연구소").
2. **사용자 인증 정보 → OAuth 클라이언트 ID → 웹 애플리케이션**.
   승인된 리디렉션 URI: `https://<프로젝트ID>.supabase.co/auth/v1/callback`
3. 클라이언트 ID와 보안 비밀을 Supabase **Authentication → Providers → Google**에 넣어요.

### 4. GitHub 토큰 (스킬 별 수 갱신용)

GitHub → Settings → Developer settings → **Fine-grained tokens** → Generate.
저장소 권한은 **Public repositories (read-only)** 만. 만든 토큰이 `GITHUB_TOKEN`.

### 5. Vercel 배포

1. https://vercel.com 에 GitHub로 가입 → **Add New → Project** → `saenggakdaero` 저장소 선택.
2. **Environment Variables**에 `.env.example`의 값을 전부 넣어요.
   - `CRON_SECRET`: 아무 긴 문자열
   - `NEXT_PUBLIC_SITE_URL`: 배포된 주소 (예: `https://saenggakdaero.vercel.app`)
3. **Deploy**.
4. Supabase **Authentication → URL Configuration**
   - Site URL: 배포된 주소
   - Redirect URLs: `https://배포주소/auth/callback`
5. 별 수를 처음 한 번 채우려면 Vercel 프로젝트 → **Settings → Cron Jobs**에서 `/api/cron/stars`를 **Run** 해요. 이후 매일 새벽 3시(한국 시간)에 자동으로 돌아요.

### 6. 운영자 계정

1. 사이트에서 카카오나 구글로 가입하고 아이디를 정해요 (예: `junseok`).
2. Supabase **SQL Editor**에서 한 줄 실행:
   ```sql
   update public.profiles set is_admin = true where handle = 'junseok';
   ```
3. 이제 오른쪽 위가 "딸깍연구소"로 보이고, 도구 연결에서 로고를 올릴 수 있어요. 공식 레시피의 숫자도 보여요.

### 7. 사이트 추천 링크 (선택)

Higgsfield 제휴에 가입했다면 SQL Editor에서:
```sql
insert into public.site_settings (key, value)
values ('refs', '{"higgsfield": "https://higgsfield.ai/?ref=내코드"}')
on conflict (key) do update set value = excluded.value;
```
레시피의 Higgsfield 버튼이 전부 이 링크로 바뀌고 "추천 링크 포함"이 붙어요.
크리에이터가 레시피에 자기 추천 링크를 넣으면 그 레시피에서는 그 링크가 먼저 쓰여요.

### 8. Claude 연결 켜기 (크리에이터가 Claude 한 마디로 레시피 올리기)

1. Supabase **Authentication → OAuth Server**에서 OAuth 2.1 서버를 켜요.
   - Authorization Path: `/oauth/consent`
   - **Dynamic client registration**: 켜기 (Claude가 스스로 등록해요)
2. 끝이에요. 크리에이터는 사이트의 `/connect` 페이지 안내대로 Claude에 커넥터를 추가하면 돼요.
   커넥터 주소는 `https://배포주소/api/mcp` 예요.

Claude가 할 수 있는 일: 레시피 찾기, 읽기, 내 이름으로 올리기, 고치기(수정 프롬프트 표 포함), 결과물 올리는 링크 받기, 내 레시피 숫자 보기.
결과 사진·영상은 Claude가 준 링크(`/r/<id>/media`)에서 직접 올려요.

---

## 내 컴퓨터에서 돌려보기

```bash
npm install
cp .env.example .env.local   # 값 채우기
npm run dev                  # http://localhost:3000
```
Supabase 값이 없어도 공식 레시피, 스킬 순위, 도구 연결은 보여요. 로그인, 올리기, 댓글은 Supabase가 있어야 돼요.

## 내용 고치기

- 공식 레시피, 스킬 목록, 도구 목록: `data/seed.json`
- 공식 레시피 영상: `public/media/`
- 새 스킬을 순위에 넣으려면 `data/seed.json`의 `skills`에 추가하면 다음 크론부터 별 수가 자동으로 붙어요.

## 주소

| 주소 | 내용 |
|---|---|
| `/` | 레시피 피드 |
| `/r/<id>` | 레시피 (DM에 넣는 짧은 주소) |
| `/r/<id>?from=reel1` | 어디서 왔는지 기록 |
| `/u/<아이디>` | 프로필 |
| `/skills`, `/skills/<id>` | 스킬 순위, 스킬 상세 |
| `/tools`, `/tools/<id>` | 도구 연결 |
| `/upload` | 레시피·스킬 소개 올리기 |
| `/connect` | Claude에 딸깍연구소 연결하는 법 |
| `/api/mcp` | Claude 연결 주소 |
