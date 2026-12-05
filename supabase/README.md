# Supabase 연결 가이드

## 1. 마이그레이션 실행
Supabase 대시보드 → **SQL Editor** → New query →
`supabase/migrations/20261205000000_interviewfit_init.sql` 전체를 붙여넣고 **Run**.

생성되는 것
- 테이블 6개: `profiles`, `experiences`, `interview_sessions`, `answers`, `evaluations`, `consents`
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

## 4. 실행
```bash
npm run dev
```
`/login` 또는 `/signup` → **테스트 계정으로 시작** → 대시보드.
모든 기록은 `TEST_ACCOUNT_ID` 사용자로 저장돼요.

## 5. 전체 흐름을 Supabase로 테스트 (선택)
```bash
npm run test:supabase
```
앱 E2E 12개를 Supabase에 연결해 실행해요. 테스트마다 임시 사용자를 만들고, 끝나면 그 사용자의 데이터를 지워요.

## 샘플 데이터 넣기
샘플은 테스트 계정 ID(`TEST_ACCOUNT_ID`, 기본 `00000000-0000-4000-8000-000000000001`)를 `user_id`로 넣으면 앱에 바로 나타나요.
- 질문 ID(`question_id`)는 `src/content/questions.ts`의 ID (예: `b-intro-1`, 꼬리질문 `b-intro-1-f`)
- 항공사 ID(`airline_id`)는 `src/config/airlines.seed.json`의 ID (예: `ke`, `oz`, `tw`)
- `interview_sessions.questions`: `[{"questionId":"b-intro-1","parentQuestionId":null}]`
- `answers.active_ms`는 1~120000, 음성 답변만. 텍스트 답변은 `null`
- `evaluations.result`는 `src/domain/evaluation.ts`의 `EvaluationResult` 형식
