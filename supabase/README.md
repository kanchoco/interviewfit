# Supabase 연결 가이드

## 1. 마이그레이션 실행
Supabase 대시보드 → **SQL Editor** → New query → 아래 파일을 순서대로 전체 붙여넣고 **Run**.
1. `supabase/migrations/20261205000000_interviewfit_init.sql`
2. `supabase/migrations/20261206000000_auth_and_demo.sql` (Phase 4: 계정·세션·가입 동의·`is_sample`)
3. `supabase/migrations/20261207000000_notifications.sql` (Phase 5: 알림·수신 설정·공지)

생성되는 것
- 연습 데이터 테이블 6개: `profiles`, `experiences`, `interview_sessions`, `answers`, `evaluations`, `consents`
- 계정 테이블 4개: `app_users`, `auth_sessions`, `auth_attempts`, `account_consents` + 함수 `if_create_account`, `if_add_attempt` (service role만 실행)
- RLS 켜짐 + 정책 없음 → 브라우저용 anon 키로는 어떤 데이터도 읽거나 쓸 수 없음
- 비공개 Storage 버킷 `interview-audio` (최대 12MB, 음성 형식만)

여러 번 실행해도 안전해요.

## 2. 키 넣기
대시보드 → **Project Settings → API**에서 값을 복사해 프로젝트 루트의 `.env.local`에 넣어요 (`.env.example` 참고).

| 변수 | 위치 |
|---|---|
| `SUPABASE_URL` | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | `service_role` (secret) 키 |
| `SUPABASE_ANON_KEY` | `anon` (public) 키, 점검용 선택 |

service role 키는 모든 권한을 가진 비밀 키예요. 채팅·깃허브·`NEXT_PUBLIC_` 변수에 넣지 마세요.

## 3. 점검
```bash
npm run db:check            # 테이블, 비공개 버킷, RLS 확인
npm run db:check -- --write # 임시 데이터로 쓰기·업로드 왕복 확인 (흔적 남기지 않음)
```

## 4. 발표용 계정과 샘플 데이터
`.env.local`에 `APP_ENV=local`, `ENABLE_DEMO_SEED=true`, `DEMO_ACCOUNT_ENABLED=true`, `DEMO_TEST_PASSWORD`, `DEMO_SEED_ALLOWED_DB`(프로젝트 ref)를 넣고
```bash
npm run demo:seed -- --dry-run   # 쓰기 없이 검산
npm run demo:seed                # testuser01 생성 + 샘플 12세션/36답변 저장 + 검산
npm run demo:reset               # 샘플만 다시 만들기
npm run demo:remove              # 발표 후 계정·데이터 삭제
```

## 5. 실행
```bash
npm run dev
```
`/signup`에서 가입하거나 `/login`에서 로그인. 발표용 계정은 `http://localhost:3000`으로 접속했을 때만 로그인돼요.

## 6. 전체 흐름을 Supabase로 테스트 (선택)
```bash
npm run test:supabase
```
테스트마다 새 회원을 만들고 끝나면 탈퇴 처리해요. 발표용 계정 시나리오도 실행되므로 먼저 `npm run demo:seed`를 해 두고, 끝난 뒤 `npm run demo:reset`으로 정리하세요.
