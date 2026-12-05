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
npm run dev                  # http://localhost:3000/login → "로컬 개발 계정으로 시작"
```
- **인증**: 회원가입 기능은 없어요. `AUTH_MODE=test-account`면 테스트 계정 하나로 배포 환경에서도 동작하고, 설정하지 않으면 개발 환경에서만 브라우저별 로컬 계정을 써요. 실제 서비스 전에 `src/lib/auth`의 `getCurrentUser`를 실제 인증으로 교체해야 해요.
- **저장소**: Supabase(아래 "Supabase 연결"). 환경변수가 없으면 개발 환경에서만 파일 저장소(`.data/`, git 제외)를 써요.
- **전사·평가**: `GROQ_API_KEY`(무료) 또는 `OPENAI_API_KEY`가 있으면 제출 후 전사 → 모델 평가(JSON schema, 근거 구절 원문 검증). 키가 없으면 녹음은 저장하고 '전사 미연동' 상태로 표시해요.
- **데모 모드**: 설정에서 켜고 끄며, 읽기 전용 샘플 데이터(실제 계정 데이터와 분리)를 보여줘요. 켜져 있으면 모든 앱 화면에 '샘플 데이터' 배너가 표시되고 쓰기 API는 409로 막혀요.

### 환경변수
| 이름 | 필수 | 설명 |
|---|---|---|
| `GROQ_API_KEY` | 선택(권장) | 무료 티어로 전사(`whisper-large-v3`)·평가(`openai/gpt-oss-120b`). 없으면 미연동 상태 |
| `OPENAI_API_KEY` | 선택 | 유료 대안. 전사 `gpt-transcribe`, 평가 `gpt-6.1-terra` (Groq 키가 있으면 Groq 우선) |
| `AI_PROVIDER` / `AI_TRANSCRIBE_MODEL` / `AI_EVAL_MODEL` | 선택 | 공급자·모델 직접 지정 |
| `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` | 필수(운영) | Supabase 연결, 서버 전용 |
| `TEST_ACCOUNT_ID` | 선택 | 테스트 계정 UUID |
| `AUDIO_SIGNING_SECRET` | 운영 필수 | 음성 재생 서명 URL. 미설정 시 프로세스마다 임의 생성 |
| `IF_DATA_DIR` | 선택 | 개발 파일 저장소 위치 (기본 `.data`) |
| `AUTH_MODE` | 선택 | `test-account`(과제·시연), `dev`(개발 기본), `disabled` |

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

## Supabase 연결 (과제용 테스트 계정)

- DB: Supabase Postgres. 스키마 `supabase/migrations/20261205000000_interviewfit_init.sql`, 연결 순서는 `supabase/README.md`
- 접근: 서버(Route Handler, Server Component)만 service role 키로 접근. 브라우저에는 Supabase 키를 노출하지 않고, RLS(정책 없음)로 anon 접근을 막음. 모든 쿼리에 `user_id` 조건
- 음성: 비공개 버킷 `interview-audio`, 재생은 소유권 확인 + 5분 서명 URL
- 인증: 회원가입 기능 없이 `AUTH_MODE=test-account`로 테스트 계정 하나를 사용 (회원가입 화면은 시안 전달 후 진행)
- 저장소 선택: Supabase 환경변수가 있으면 Supabase, 없으면 개발 환경에서만 `.data` 파일 저장소
- 답변 시간 검증: 업로드한 음성 파일 길이를 서버에서 읽어(music-metadata) 클라이언트 값을 제한
- AI: 과제용 기본은 Groq 무료 티어 (`GROQ_API_KEY`). 전사 `whisper-large-v3`(구간 타임스탬프 포함), 평가 `openai/gpt-oss-120b`(strict JSON schema). OpenAI 키를 넣으면 `gpt-transcribe` + `gpt-6.1-terra`로 전환
  - Groq 무료 한도(콘솔 기준 변동 가능): 전사 분당 20회·하루 2,000회·하루 음성 8시간, gpt-oss-120b 분당 8K·하루 200K 토큰 → 평가 하루 약 80건 안팎
  - 한도를 넘으면 해당 답변은 '분석 실패'로 남고 리포트에서 다시 시도할 수 있어요

| 명령 | 설명 |
|---|---|
| `npm run db:check` | 테이블·버킷·RLS 점검 (`-- --write`로 쓰기 왕복) |
| `npm run test:supabase` | 앱 E2E를 Supabase에 연결해 실행 |
