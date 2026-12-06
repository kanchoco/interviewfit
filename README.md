# InterviewFit 퍼블릭 페이지 (프론트엔드)

| 경로 | 상태 | 명세 / 시안 |
|---|---|---|
| `/` | 랜딩페이지 | `CLAUDE.md`, `references/landing-approved.png` |
| `/how-it-works` | 이용 방법 | `CLAUDE_ADDON.md`, `references/how-it-works.png` |
| `/pricing` | 요금제 | `CLAUDE_ADDON.md`, `references/pricing.png` |
| `/login`, `/signup`, `/terms`, `/privacy` | 준비 중 화면 (개발 환경에서는 로컬 계정 시작 버튼) | `CLAUDE.md` |
| `/dashboard` 외 로그인 이후 앱 | Phase 3 사용자 플랫폼 | `CLAUDE_APP.md`, `references/app/` |

## 스택
- Next.js 15 (App Router) + TypeScript + CSS Modules
- 폰트: `pretendard` npm 패키지(dynamic subset, 로컬 번들. 외부 폰트 요청 없음)
- 아이콘: 제공 SVG의 path를 `src/components/ui/Icon.tsx`에 인라인(currentColor). 제공 세트에 없는 `refresh`, `close`만 `lucide-react`
- 테스트: Playwright (`@playwright/test`)

## 실행
```bash
npm install
npm run dev          # http://localhost:3000
npm run typecheck
npm run lint
npm run build && npm run start
npm test             # 빌드 후 실행. 기본은 로컬 Chrome(channel: chrome)
# Chrome이 없으면: npx playwright install chromium && PW_CHANNEL= npm test
```

## 구조
```
src/
  app/
    layout.tsx                 # 메타데이터, 폰트, skip link
    (marketing)/layout.tsx     # 공통 헤더/푸터
    (marketing)/page.tsx       # 랜딩
    (marketing)/{how-it-works,pricing,terms,privacy}/page.tsx   # 준비 중
    (auth)/{login,signup}/page.tsx                               # 준비 중
  components/
    marketing/                 # 섹션 (Server Component). MobileMenu만 Client
    marketing/previews/        # 제품 화면 예시 (HTML/CSS/SVG)
    ui/                        # Button, Brand, Icon, Container, PreviewFrame, Waveform
  config/routes.ts             # 링크 경로 중앙화
  config/featureAvailability.ts# planned | preview | available
  content/landing.ts           # 카피, 섹션 순서, 태그, 상태 노트
public/assets/                 # backgrounds, brand, icons
references/                    # 개발용 시안 (배포 경로 아님)
tests/landing.spec.ts
```

## 기능 상태 바꾸기
`src/config/featureAvailability.ts`의 값을 `available`로 바꾸면 관련 "제공 예정"/"예시" 라벨과 안내 문구가 자동으로 사라집니다.
- `freeExpertFeedback`을 `available`로 바꾸면 하단 CTA 문구가 "무료 모의면접과 전문가 피드백"으로 바뀝니다.
- `expertReview`, `followUpQuestions`, `dataRubric`, `voiceAnalysis`도 같은 방식입니다.

## Phase 2: 이용 방법 · 요금제

- 공통: `PageHero`(하위 페이지 히어로), `SectionHeading`, 헤더 `aria-current`(`HeaderNav`), `FinalCTA` 문구 props, `AnswerReport`(히어로·노트북·분석 미리보기 공유)
- 콘텐츠: `src/content/how-it-works.ts`, `src/content/pricing.ts`
- 요금·기능 상태: `featureAvailability.ts`의 `freeTrial`, `monthlySubscription`, `expertCoaching`, `shortTermPass`, `institutionLicense`, `answerRetryCompare`, `textAnswer`
- FAQ는 `button[aria-expanded]` + `role="region"` 패널(Client Component). 나머지는 Server Component
- AI 생성 인물(`public/assets/previews/interview-avatar.webp`)은 이용 방법 히어로의 노트북 미리보기에만 사용 (실제 면접관·합격생으로 소개하지 않음)

### Phase 2 시안과 다른 점
| 항목 | 시안 | 구현 | 이유 |
|---|---|---|---|
| 분석 카드 점수 | 76점, 82/74/72 | 종합 "양호", 항목별 양호/보완 | 실제 성과로 오인 방지 |
| 질문 칩 | 대한항공 · 객실승무원 | 항공사별 질문 · 객실승무원 / 국내 항공사 | 항공사 상표 미사용 |
| 월 구독 버튼 | 구독 시작하기 | 무료로 시작하기 → `/signup` + 결제 오픈 전 안내 | 결제 미연동, 허위 결제 금지 |
| 무료/전문가 카드(모바일) | 화살표(›)가 있는 행 | 화살표 없는 정보 카드 | 눌러도 반응 없는 클릭 모양 방지 |
| 전문가 코칭 아이콘 | 건물 | 말풍선, 건물은 기관·대학 라이선스에 사용 | Addon 명세 권장 |
| 이용 옵션 바 | 한 줄 설명 | 단기 이용권·기관 라이선스 "준비 중" + 일시정지 검토 중 | 미확정 정책 명시 |
| 04 체크 목록 | 3항목 | 재답변 비교, 전문가 개별 코멘트 추가(제공 예정) | Addon 명세 ④ |
| 이용 방법 히어로(태블릿·모바일) | 미리보기 없음 | 동일하게 생략 | 시안 준수 |

## 시안과 다른 점 (랜딩)
| 항목 | 시안 | 구현 | 이유 |
|---|---|---|---|
| 04 제목 | 실전형 면접 무제한 연습 | 실전형 면접 연습 | 요금 정책 미확정, "무제한" 약속 금지 |
| 02 제목 | AI와 인간 전문가의 검증 | AI와 면접관 출신 인간 전문가 검증 | 명세 문구 |
| 히어로 분석 카드 | 76점, 82/74/72 | 종합 "양호", 항목별 양호/보완 | 실제 성과로 오인 방지 |
| 04 헤더 | 대한항공 · 객실승무원 | 항공사별 질문 · 객실승무원 | 항공사 상표 미사용 |
| 04 "실시간 분석" | 실시간 분석 | 발화 지표 + "예시" 라벨, 꼬리질문 "제공 예정" | 미구현 기능을 동작하는 것처럼 보이지 않게 |
| 01 기준 출처 | 출처 목록 | 같은 목록 + "데이터 확보 및 기준 검증 예정" | 출처를 만들어내지 않음 |
| 하단 CTA | 무료 모의면접과 전문가 피드백 | 무료 모의면접 + "전문가 피드백 제공 예정" | 전문가 피드백 무료 제공 미확정 |
| 768–1023px | (시안 없음) | 1열 배치 | 2열에서 프리뷰가 지나치게 좁아짐 |

## 남은 TODO
- 인증(로그인/회원가입), 결제 연동
- 무료 체험 횟수·범위, 월 구독 이용 한도·최종 가격, 전문가 코칭 가격, 단기 이용권·기관 라이선스, 일시정지·해지·환불 정책 확정 후 `/pricing` 반영
- 전문가 검증 운영, 합격생 답변 데이터 확보 및 평가 기준 검증
- 실제 AI 평가, STT, 음성 지표, 꼬리질문
- 이용약관·개인정보처리방침 실제 문서 게시
- 사업자 정보(주소, 사업자번호, 고객센터)는 확정 후 푸터에 추가

## Phase 3: 사용자 학습 플랫폼

### 실행
```bash
npm install
cp .env.example .env.local   # 필요한 값만 채우기
npm run dev                  # http://localhost:3000/signup 에서 가입 또는 /login
```
- **인증**: Phase 4의 자체 회원가입·로그인 (아래 "Phase 4" 참고).
- **저장소**: Supabase(아래 "Supabase 연결"). 환경변수가 없으면 개발 환경에서만 파일 저장소(`.data/`, git 제외)를 써요.
- **전사·평가**: `GROQ_API_KEY`(무료) 또는 `OPENAI_API_KEY`가 있으면 제출 후 전사 → 모델 평가(JSON schema, 근거 구절 원문 검증). 키가 없으면 녹음은 저장하고 '전사 미연동' 상태로 표시해요.
- **샘플 데이터**: Phase 3의 페이지 고정 데모 모드는 Phase 4에서 제거했어요. 발표용 계정 testuser01의 DB 기록으로 대체합니다.

### 환경변수
| 이름 | 필수 | 설명 |
|---|---|---|
| `GROQ_API_KEY` | 선택(권장) | 무료 티어로 전사(`whisper-large-v3`)·평가(`openai/gpt-oss-120b`). 없으면 미연동 상태 |
| `OPENAI_API_KEY` | 선택 | 유료 대안. 전사 `gpt-transcribe`, 평가 `gpt-6.1-terra` (Groq 키가 있으면 Groq 우선) |
| `AI_PROVIDER` / `AI_TRANSCRIBE_MODEL` / `AI_EVAL_MODEL` | 선택 | 공급자·모델 직접 지정 |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | 필수(운영) | Supabase 연결, 서버 전용 |
| `AUDIO_SIGNING_SECRET` | 운영 필수 | 음성 재생 서명 URL. 미설정 시 프로세스마다 임의 생성 |
| `IF_DATA_DIR` | 선택 | 개발 파일 저장소 위치 (기본 `.data`) |
| `APP_ENV` 외 Phase 4 변수 | | 아래 "Phase 4" 표 참고 |

### 구조
```
src/app/(app)/                 AppShell + 인증 가드, 8개 화면
src/app/api/                   interviews, answers(전사·평가·음성), experiences, profile, consents, demo, account, dev-session
src/config/airlines.ts         항공사 단일 source of truth (airlines.seed.json)
src/config/interview-policy.ts 40~60초 권장, 60초 안내, 120초 안전 상한, 기본 3문항, 꼬리질문 1개
src/domain/                    metrics(주간 집계·답변 시간), evaluation(습관·근거 검증), insights(취약점·추세), experience, interview
src/lib/                       auth, db(파일/데모 저장소), storage(비공개 음성·서명 URL), ai(OpenAI REST), evaluation-service
src/content/                   공통 연습 질문(questions), 평가 기준(rubrics)
supabase/migrations/           Supabase 스키마 (테이블, RLS, 비공개 버킷)
```

### 지표 정의
- **한 주 인터뷰 연습 누적 시간**: Asia/Seoul 월요일 00:00 ~ 현재, 제출된 음성 답변의 활성 녹음 시간 합(일시정지·대기 제외, 재답변 포함, 텍스트 제외, answer ID 중복 제거, 120초 상한). 지난주 같은 경과 구간과 비교하며 지난주 기록이 없으면 비교를 표시하지 않아요.
- **답변 시간**: 초 단위 내림 기준 40~60초 권장, 미만 짧음, 초과 김, 음성 없음 측정 불가. 길이로 점수·합격을 판단하지 않아요.
- **불필요한 언어 습관**: 습관어·불필요한 반복·장황한 연결 표현 후보(확신도 높음·보통만 집계). 지시어로 쓰인 '그', '저'는 제외. 전사에서 습관어가 지워졌을 수 있음을 표시.
- **말하기 속도**: 전사 글자 수(공백·문장부호 제외) ÷ 활성 녹음 분. 기준이 검증되지 않아 적정 여부는 판단하지 않아요.
- **활성 녹음 시간 검증**: 클라이언트 값을 [1초, 120초]로 제한해 저장하고, 전사 API가 길이를 돌려주면 그 값으로 다시 상한을 보정해요.

### 테스트
```bash
npm run build && npm test     # unit + public(next start) + app(next dev, 가짜 마이크)
```

### Phase 3 시안과 다른 점
| 항목 | 시안 | 구현 | 이유 |
|---|---|---|---|
| 대시보드 인사 | 다빈님, … | 표시 이름이 있을 때만 이름, 없으면 일반 인사 | 이름 하드코딩 금지 |
| KPI | 3개 | 평가 점수가 있을 때만 4번째 카드 | 명세 4장 |
| 피드백 리포트 점수 | 76점, 82/74/72 등 | 실제 평가값, 미연동이면 '측정 불가' | 임의 점수 금지 |
| 답변 분석 '3회' 등 | 횟수 강조 | 후보 수는 보조 지표, 원문 구절과 함께 | 명세 7장 |
| 반복 훈련 '연습하기' | 고정 목록 | 실제 기록에서 도출한 취약점과 추천 이유, 같은 질문 재답변 | 완료/횟수 조작 금지 |
| 구독 관리(구 시안) | 무료 5회, 무제한, 인기 요금제 | 구독 없음·결제 오픈 예정, 무료/전문가 제공 예정 | 미확정 정책 |
| 항공사 로고 | 각 사 로고 | 공통 plane 아이콘 + 이름 | 공식 로고 미확보 |

### 미구현 / 제공 예정
- 실제 회원가입·로그인 (인증 공급자), 운영 DB 어댑터, 객체 저장소
- 결제·구독, 무료 체험 정책, 전문가 코칭·검토 요청 (UI는 비활성 + 제공 예정)
- 항공사별 검수 질문·합격 데이터 (현재 모두 '공통 연습 질문')
- 알림, AI 기반 꼬리질문 생성 (현재 질문 은행의 고정 꼬리질문)
- 실제 OpenAI 호출은 이 환경에서 네트워크가 막혀 검증하지 못했어요 (키 없는 경로만 E2E 검증)

## Supabase 연결

- DB: Supabase Postgres. 스키마 `supabase/migrations/20261205000000_interviewfit_init.sql`, 연결 순서는 `supabase/README.md`
- 접근: 서버(Route Handler, Server Component)만 service role 키로 접근. 브라우저에는 Supabase 키를 노출하지 않고, RLS(정책 없음)로 anon 접근을 막음. 모든 쿼리에 `user_id` 조건
- 음성: 비공개 버킷 `interview-audio`, 재생은 소유권 확인 + 5분 서명 URL
- 인증: 자체 계정(`app_users`)과 세션(`auth_sessions`), 스키마 `supabase/migrations/20261206000000_auth_and_demo.sql`
- 저장소 선택: Supabase 환경변수가 있으면 Supabase, 없으면 개발 환경에서만 `.data` 파일 저장소
- 답변 시간 검증: 업로드한 음성 파일 길이를 서버에서 읽어(music-metadata) 클라이언트 값을 제한
- AI: 과제용 기본은 Groq 무료 티어 (`GROQ_API_KEY`). 전사 `whisper-large-v3`(구간 타임스탬프 포함), 평가 `openai/gpt-oss-120b`(strict JSON schema). OpenAI 키를 넣으면 `gpt-transcribe` + `gpt-6.1-terra`로 전환
  - Groq 무료 한도(콘솔 기준 변동 가능): 전사 분당 20회·하루 2,000회·하루 음성 8시간, gpt-oss-120b 분당 8K·하루 200K 토큰 → 평가 하루 약 80건 안팎
  - 한도를 넘으면 해당 답변은 '분석 실패'로 남고 리포트에서 다시 시도할 수 있어요

| 명령 | 설명 |
|---|---|
| `npm run db:check` | 테이블·버킷·RLS 점검 (`-- --write`로 쓰기 왕복) |
| `npm run test:supabase` | 앱 E2E를 Supabase에 연결해 실행 |

## Phase 4: 회원가입 · 로그인 · 발표용 데이터

브랜치 `feat/auth-demo`. 기준 문서 `CLAUDE_AUTH.md`(비밀번호 값은 지운 사본), 시안 `references/auth-approved.png`, 문안 `legal/consent-draft.md`, 샘플 `seed/`.

### 인증 방식
- 이메일·아이디(영문 소문자·숫자 4~20자)·비밀번호(영문·숫자·특수문자 포함 8~128자) 자체 계정. 외부 인증 공급자 없음
- 비밀번호: Node `crypto.scrypt`(N=2^15, r=8, p=1, 솔트 16바이트) 해시만 저장. 평문은 DB·로그·브라우저 저장소에 남기지 않음
- 가입: 서버에서 형식·확인 일치·필수 동의·중복을 다시 검증하고, 계정과 동의 기록을 한 트랜잭션(`if_create_account`)으로 저장. 성공하면 바로 세션 발급 → 완료 화면 → 대시보드
- 로그인: 이메일 또는 아이디. 실패 사유를 구분하지 않는 한 문장 안내, 없는 계정도 같은 시간만큼 해시 계산. 같은 식별자 5회·같은 IP 30회 실패 시 15분 대기(DB 기반)
- 세션: 무작위 32바이트 토큰 쿠키(HttpOnly, SameSite=Lax, HTTPS면 Secure), DB에는 SHA-256 해시만. 로그인 상태 유지 OFF(기본)는 브라우저 세션 쿠키 + 서버 12시간, ON은 30일. 로그인마다 새 토큰, 로그아웃은 서버 세션 삭제
- CSRF: 상태 변경 API는 `middleware.ts`에서 Origin·Sec-Fetch-Site가 같은 출처일 때만 허용
- 페이지·API 모두 서버에서 세션과 `user_id` 소유권 확인 (다른 회원 기록은 404, 비로그인 401)
- 비밀번호 찾기·재설정: 이메일 발송 기능이 없어 "기능 준비 중" 화면만 제공 (가짜 발송 없음)
- 회원 탈퇴: 설정 > 회원 탈퇴 (계정·세션·동의·연습 기록·음성 삭제)

### 동의
- 가입 2단계: [필수] 이용약관, [필수] 개인정보 수집·이용, [안내] 처리 위탁(체크 없음), [선택] 마케팅 수신. 전체 동의는 선택 포함, 기본 OFF. 각 행 상세 dialog
- `account_consents`에 항목별 동의 여부·버전(`draft-2026-12-06`)·시각 저장. 마케팅은 설정에서 철회 가능 (발송 시스템이 없어 실제 발송 없음)
- 음성 녹음·AI 분석 동의는 가입이 아니라 면접 기능 첫 사용 시 별도로 받음 (Phase 3 그대로)
- `/terms`, `/privacy`는 "검토용 초안"으로 공개. 운영자·연락처·위탁업체는 확정 전이라 적지 않음

### 발표용 계정 testuser01
- 일반 가입 규칙에 예외 없음. `testuser*`는 일반 가입에서 예약어로 막히고, 계정은 서버 시드 스크립트로만 생성
- 비밀번호는 서버 전용 환경변수 `DEMO_TEST_PASSWORD`로만 주입. 저장소·클라이언트 번들·로그인 화면 어디에도 없음 (번들 검사 테스트 포함)
- 로그인 허용 조건: `DEMO_ACCOUNT_ENABLED=true` 이고 `APP_ENV=local`(localhost 접속만) 또는 `demo-staging`. 그 외(값 없음 포함)는 운영으로 보고 비밀번호가 맞아도 로그인·기존 세션 모두 거부
- 관리자 권한 없음 (일반 회원과 같은 권한)

### 환경변수 (Phase 4)
| 이름 | 설명 |
|---|---|
| `APP_ENV` | `local` / `demo-staging` / `production`(기본) |
| `DEMO_ACCOUNT_ENABLED` | `true`일 때만 발표용 계정 로그인 허용 (위 조건과 함께) |
| `ENABLE_DEMO_SEED` | `true`일 때만 시드·초기화 스크립트 실행 |
| `DEMO_TEST_PASSWORD` | 발표용 계정 비밀번호 (서버 전용, 커밋 금지) |
| `DEMO_SEED_ALLOWED_DB` | 시드 대상 Supabase 프로젝트 ref 또는 호스트 (명시한 DB에만 시드) |
| `AUTH_SIGNUP_LIMIT_PER_HOUR` | 자동 테스트 서버 전용. IP당 가입 한도 조정 (기본 10) |

### 마이그레이션
Supabase SQL Editor에서 순서대로 실행 (여러 번 실행해도 안전)
1. `supabase/migrations/20261205000000_interviewfit_init.sql`
2. `supabase/migrations/20261206000000_auth_and_demo.sql` (계정·세션·시도 제한·가입 동의 테이블, `is_sample` 컬럼, 가입 트랜잭션 함수)

확인: `npm run db:check -- --write`

### 샘플 데이터 명령
| 명령 | 설명 |
|---|---|
| `npm run demo:seed -- --dry-run` | DB에 쓰지 않고 변환·검산만 |
| `npm run demo:seed` | testuser01 생성(또는 비밀번호 갱신) + 샘플 upsert + 저장소에서 다시 읽어 검산 |
| `npm run demo:reset` | testuser01의 샘플만 지우고 다시 시드 (새로 연습한 기록은 유지) |
| `npm run demo:reset -- --include-practice` | testuser01의 모든 기록을 지우고 다시 시드 |
| `npm run demo:remove` | 발표 종료 후 testuser01 계정과 데이터 삭제 |

- 결정적 UUID(fixture ID + 계정 ID)로 upsert → 몇 번 실행해도 중복 없음. 일반 회원 데이터는 조회·수정·삭제하지 않음
- 같은 아이디·이메일의 일반 계정이 있으면 덮어쓰지 않고 중단
- 날짜: 기준일 2026-12-06(KST)과 실행일의 차이만큼 세션·답변·평가 시각을 함께 이동, 순서 유지, 미래 시각 없음
- 샘플은 `is_sample=true`, 답변 시간 출처 `synthetic_fixture`, 음원 없음, 평가 `fixture-not-ai`(AI 평가 아님), 기준 `demo-common-v1`(발표용 모의 기준). 화면에 "샘플" 표시, 음성 재생 대신 "음성 파일이 없어요", 합성 시간으로 말하기 속도·분당 습관 횟수를 계산하지 않음
- 검산(기준일 실행): 세션 12, 답변 36, 평가 36, 경험 6, 질문 9, 재답변 27, 주간 638초(10분 38초), 전체 1,914초(31분 54초)
- 샘플 질문은 질문 은행이 아니라 세션 기록(`questions[].snapshot`)에 문구가 저장되어 DB만으로 렌더링

### 로컬 실행 (발표 준비)
```bash
npm install
cp .env.example .env.local     # SUPABASE_*, DEMO_TEST_PASSWORD 채우기
# Supabase SQL Editor에서 마이그레이션 2개 실행
npm run db:check -- --write
npm run demo:seed
npm run dev                    # http://localhost:3000 (localhost로 접속해야 발표용 계정 로그인 가능)
```

### 테스트
```bash
npm run lint && npm run typecheck && npm run build
npx playwright test            # unit + public(next start) + app(next dev, 테스트 전용 .data-test에 시드)
```
자동 테스트는 발표용 비밀번호 대신 테스트 전용 값으로 `.data-test`에 시드해요. `npm run test:supabase`는 Supabase에 testuser01이 시드되어 있고 `DEMO_TEST_PASSWORD`가 설정된 상태에서 실행하세요 (발표용 계정의 새 연습 기록이 하나 생겨요, `npm run demo:reset`으로 정리).

### 시안과 다른 점
- 가입 2단계 버튼: 시안 "다음" → "가입하기". 이 버튼에서 실제로 계정이 만들어져서 의미를 분명히 함
- 위탁 행: 시안 "[필수] 개인정보 처리 위탁 동의" 체크 → "[안내] 개인정보 처리 위탁 안내" 열람 행 (문안 초안 지시: 실제 위탁 계약 확인 전 필수 동의로 받지 않음)
- "로그인 상태 유지": 시안은 체크된 상태 → 기본 OFF (CLAUDE_AUTH.md 제안)
- 이메일 예시: 시안의 실제 주소 대신 `user@example.com`
- 2·3단계 카드에도 로고와 제목을 같은 위치에 둬 단계 이동 시 레이아웃이 흔들리지 않게 함
- 로그인·가입 화면에는 사이트 헤더를 두지 않음 (시안처럼 카드만, 로고가 홈 링크)
- 390px에서는 긴 비밀번호 placeholder가 잘려 보여요. 입력을 시작하면 아래에 조건 체크(8~128자·영문·숫자·특수문자)가 표시됩니다

### 미구현 / 확인 필요
- 이메일 인증, 비밀번호 찾기·재설정, 비밀번호 변경 (메일 발송 수단 없음)
- 실제 위탁·국외 이전 고지 (Supabase·Groq 사용 시 계약·고지 확인 필요), 운영자 정보, 법률 검토
- 마케팅 발송 시스템 (동의만 기록, 발송 없음), 만 14세 미만 확인 절차
- 결제, 전문가 검토, 실제 합격 데이터
- 공개 배포 전: 발표용 계정 삭제(`npm run demo:remove`), `APP_ENV=production`, `DEMO_ACCOUNT_ENABLED` 미설정

## Vercel 배포

1. Vercel → **Add New → Project** → GitHub `kanchoco/interviewfit` Import (Framework: Next.js, 설정 기본값 그대로)
2. **Environment Variables**에 아래 값을 넣고 Deploy

| 이름 | 값 |
|---|---|
| `SUPABASE_URL` | `https://whywexoggvdwgyfthjbn.supabase.co` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase 비밀 키 (Sensitive로 저장) |
| `GROQ_API_KEY` | 음성 전사·AI 평가를 쓸 때 |
| `AUDIO_SIGNING_SECRET` | 임의의 긴 문자열 (`openssl rand -base64 32`) |
| `APP_ENV` | 발표 기간 `demo-staging`, 발표 후 `production` |
| `DEMO_ACCOUNT_ENABLED` | 발표 기간 `true`, 발표 후 삭제 |

- `DEMO_TEST_PASSWORD`, `ENABLE_DEMO_SEED`, `DEMO_SEED_ALLOWED_DB`는 시드 스크립트용이라 Vercel에 넣지 않아요 (시드는 로컬에서 실행)
- 환경변수를 바꾼 뒤에는 **Deployments → Redeploy**를 해야 반영돼요
- **Settings → Functions → Function Region**을 Supabase 프로젝트 리전과 같은 곳으로 맞추면 화면이 빨라져요 (Supabase **Project Settings → General**에서 확인, 서울이면 `icn1`)
- 발표 후: 로컬에서 `npm run demo:remove` → Vercel에서 `APP_ENV=production`, `DEMO_ACCOUNT_ENABLED` 삭제 → Redeploy

## Phase 5: 알림

브랜치 `feat/notifications`. 기준 문서 `CLAUDE_NOTIFICATIONS.md`, 시안 `references/notifications-approved.png`, 아이콘 `public/assets/icons/notifications/`, 샘플 `seed/notifications.demo.json`.

### 화면
- 헤더 벨: 읽지 않은 수 배지(1~99, 99+, 0이면 숨김), 접근성 레이블에 실제 수. 드롭다운은 최근 5건, 열기만 해서는 읽음 처리 안 함, 모두 읽음, 모든 알림 보기, Esc·바깥 클릭으로 닫기, 방향키 이동. 모바일은 헤더 아래 화면 폭 시트
- `/notifications`: 전체·학습·피드백·서비스 탭, 읽지 않은 알림만, 20건씩 더 보기(created_at+id 커서), 개별 읽음, 모두 읽음, 설정 링크. 필터는 URL에 남아 새로고침해도 유지
- `/notifications/[id]`: 아이콘, 제목, 한국 시간 날짜, 본문(공지는 DB 본문), 연결 화면 버튼. 열면 읽음 처리. 대상이 삭제되면 버튼 대신 안내
- `/settings/notifications`: 유형별 수신 설정(저장 후 새 알림에만 적용), 계정 보안은 끌 수 없음, 이메일·웹 푸시는 "제공 예정"(토글 없음)
- 알림 클릭은 `/notifications/{id}/open`을 거쳐 소유권 확인 → 읽음 처리 → 연결 화면으로 이동

### 알림이 만들어지는 실제 이벤트
| 유형 | 조건 | 이동 |
|---|---|---|
| 면접 피드백 | 세션 완료 + 질문별 최신 답변 전부에 AI 평가(점수) 저장. 규칙 기반 평가만 있으면 만들지 않음 | `/reports/{id}` |
| 반복 훈련 추천 | 위와 같은 시점, 이번 면접 평가에서 확인된 취약점 1개 (세션·취약점당 1회) | `/interview/{id}?retry={answerId}` |
| 주간 학습 리포트 | Vercel Cron 월요일 09:00 KST(`CRON_SECRET` 필요), 직전 주 음성 답변이 있는 회원 | `/progress?week=YYYY-MM-DD` |
| 서비스 공지 / 질문 안내 | 운영자가 `npm run notice:publish`로 게시 (웹 관리자 화면 없음) | 알림 상세(공지 본문) / 상세 |
| 계정 보안 | 같은 아이디로 로그인 실패가 제한 횟수(5회)에 도달 | `/settings` |

- (user_id, event_key) unique로 같은 이벤트는 한 번만. 알림 실패가 면접 기록·평가 저장을 되돌리지 않음
- 알림 본문에 답변 원문·이메일·음성 URL을 넣지 않음. 연결 경로는 서버 allowlist로만 만들고 외부 URL 없음
- 상태 동기화: 실시간 연결 없이 화면이 보일 때 30초마다, 창 포커스·탭 전환 때, 읽음 처리 직후 다시 조회. 다른 탭은 BroadcastChannel로 갱신
- 생성 API는 공개하지 않음 (서버 내부 서비스만)

### 마이그레이션
SQL Editor에서 `supabase/migrations/20261207000000_notifications.sql` 실행 → `npm run db:check -- --write`

### 샘플 알림
| 명령 | 설명 |
|---|---|
| `npm run demo:seed` | 학습 샘플 + 샘플 알림 7건(읽지 않음 4건), testuser01 수신 설정 |
| `npm run demo:notifications` | 샘플 알림만 처음 상태로 (발표 리허설 후 읽음 상태 되돌리기) |
| `npm run demo:reset` | 샘플 기록·샘플 알림 삭제 후 다시 시드 |

샘플 알림은 학습 샘플과 같은 결정적 ID로 실제 세션·답변을 가리키고, 같은 날짜 이동 규칙을 따릅니다(피드백 알림 = 평가 완료 시각, 주간 알림 = 실제 월요일 09:00 KST, 미래 시각 없음). 화면에 "샘플" 표시.

### 운영 명령
| 명령 | 설명 |
|---|---|
| `npm run notice:publish -- --title "..." --body "..." [--kind question_update] [--dry-run]` | 공지 게시 + 활성 일반 회원에게 알림 |
| `npm run cron:weekly [-- --at 2026-12-07T09:00:00+09:00]` | 주간 리포트 알림을 지금 생성 (점검용) |

Vercel에는 `CRON_SECRET`(임의의 긴 문자열)을 넣어야 주간 크론이 동작해요. Hobby 플랜 크론은 지정 시각 기준 1시간 안에서 실행될 수 있어요.

### 테스트
`npm run test:int`(알림 생성 규칙 10개, 임시 파일 DB) + `npx playwright test`(알림 E2E 포함)

### 시안과 다른 점
- 아이콘 색: 시안은 유형별 색(노랑·빨강 등), 구현은 명세의 "배지 외 과도한 색상 금지"에 따라 브랜드 블루로 통일
- 질문 업데이트 문구: 시안의 "최근 기출 질문"은 실제 기출 확인 수단이 없어 쓰지 않음
- 보안 알림: 시안의 "새로운 기기 로그인 감지"는 기기 식별 기능이 없어 구현하지 않고, 실제 있는 이벤트인 로그인 실패 제한으로 대체
- 알림 클릭은 연결 화면으로 바로 이동하고, 상세 화면은 알림함의 "상세"로 열어요 (공지·보안처럼 연결 화면이 없으면 클릭 시 상세)

### 미구현
- 이메일·웹 푸시 발송, 새 기기 로그인 감지, 웹 관리자 공지 화면, 실시간 푸시(SSE/WebSocket), 알림 보존 기간(90일) 자동 삭제
