# InterviewFit Phase 4 — 인증 및 발표용 데이터 구현
## 0. 목표와 작업 방식
기존 GitHub 프로젝트에서 실제 코드 수정. 현재 package.json, lockfile, 라우트, DB, 인증, 평가 API, 디자인 토큰, 기존 CLAUDE*.md 확인 후 기존 구조 우선. 기존 공개·사용자 페이지 보존. 별도 브랜치 feat/auth-demo; 사용자 변경 reset/강제 push 금지. 이 문서 + references/auth-approved.png를 인증 UI 기준으로 사용. 기존 app 명세의 40~60초 권장, 주간 인터뷰 누적 시간, 불필요한 언어 습관 명칭 유지. 실제 저장소와 DB 접근권한이 없으면 임의 성공 보고 금지.
## 1. 디자인
확정 시안은 로그인 / 회원가입 계정 정보 / 약관 동의 / 가입 완료 네 화면. 기존 hero.webp, mark.svg, Pretendard 및 기존 공통 스타일 재사용. 새 이미지는 필요 없음. 패키지에는 동일 배경 및 심볼 복사본과 7개 신규 SVG 포함. 시안은 참고용이며 UI 전체를 이미지로 사용 금지. 데스크톱 로그인/가입 카드 중앙, 최대 폭 576~620px, white 96~100%, radius 22px, padding 40~56px, soft shadow, 입력 높이 48~52px, 주 버튼 52px, navy #0B1836/blue #1551C9, border #DCE4F0. 배경 cover, right center; mobile 390px 카드 width calc(100%-32px), padding 24px, 본문 스크롤 허용. 로고 상단, 단계 표시 가로 연결, 완료 화면 체크 원형. 실제 개인 이메일 예시 금지: user@example.com 사용. 1440/1024/390 viewport 확인.
- /login: 이메일 또는 아이디, 비밀번호 표시 토글, 로그인 상태 유지(기본 OFF 제안), 비밀번호 찾기, 로그인, 회원가입 버튼. 샘플 계정·힌트·자동 입력·데모 로그인 버튼·개발 정보 모두 없음. 오류는 계정 존재 여부 노출 없이 안내. 성공 시 /dashboard 또는 검증된 내부 returnTo.
- /signup: 1단계 이메일/아이디(영문 소문자·숫자 4~20자), 비밀번호/확인(시안의 영문·숫자·특수문자 포함 8자 이상, 실제 정책에 맞춰 UI/서버 일치, 최대 128자 제안). 비밀번호 매니저/paste 허용. 단계 전환 시 메모리에만 유지, 브라우저 영구저장 금지. 이메일 정규화 및 중복 검사, username unique lower-case. 2단계 전체 동의(선택 동의 포함임을 표시, 기본 OFF), 필수 이용약관/개인정보 수집 이용, 위탁 안내 링크, 선택 마케팅 수신. 각 행 상세 열람 dialog/accordion, 필수만으로 가입 가능. 실제 수집·위탁 근거에 따라 문구 확정. 3단계 DB 생성 성공 후에만 완료 표시, 시작하기 /dashboard (세션 발급된 경우) 또는 /login (이메일 확인 필요시 확인 안내). 가입 실패 시 현재 단계 유지, 중복 요청 방지. 기존 시안의 필수 위탁 동의 행은 법적 근거 확인 없이 강제하지 않고 안내 행으로 조정. 디자인 유지, 최소 개인정보 수집.
- /forgot-password: 실제 이메일 전송 + 일회용 만료 토큰이 가능한 경우 구현. 없으면 기능 준비 중 명시하고 가짜 전송 성공 금지. /reset-password 실제 토큰 검증. /terms /privacy: 승인 문안 공개. /logout: 서버 세션 폐기.
## 2. 인증/DB 보안
기존 인증 provider 우선. 자체 계정 등록은 정상 DB 기반, 이메일 확인 여부를 기록. 기존 provider가 email/password만 받으면 username을 서버에서 email/uid에 매핑하고 provider 인증 사용; 직접 구현 시 Argon2id 또는 검증된 scrypt/bcrypt, 임의 암호화 금지. 평문 비밀번호 DB/로그/클라이언트 저장 금지. 서버 검증, parameterized query, unique constraint, signup transaction, CSRF/origin 검사, 로그인 rate limit 및 세션 회전, HttpOnly Secure(HTTPS) SameSite 쿠키, 정상 로그아웃/만료, 장기 유지 선택의 TTL 분리. API와 페이지 모두 서버 인증/소유권 검사; RLS 사용 시 user_id 정책 검증. 개발 테스트 계정은 관리자 권한 없음. 필수 동의 버전·동의 시각·선택 결과 저장. 보관/삭제 및 철회 경로 마련. legal/consent-draft.md는 운영 승인 전 초안이며 미확정 실제 계약/운영자 기입 금지; 실제 개인정보 입력 테스트는 승인된 환경에서만.
## 3. 발표용 계정 (서버/개발 전용)
ID testuser01, PW (발표용 비밀번호는 저장소에 두지 않음, DEMO_TEST_PASSWORD로 주입). 비밀번호는 사용자가 지정한 고정 발표용 값. 일반 가입 규칙에 예외를 추가하지 말 것. 서버 전용 seed 스크립트로 정상 사용자 레코드/해시/세션 생성. 관리자가 테스트 DB에서만 명시적으로 ENABLE_DEMO_SEED=true, DEMO_TEST_PASSWORD=<로컬에서만 설정>를 설정해 실행. 환경변수는 .env.local 또는 secret store, NEXT_PUBLIC 금지. 절대 하드코딩 인증 우회, 클라이언트 비교, public 폴더 fixture, 브라우저 bundle, UI 계정 정보 표시 금지. production/public 배포에서는 계정 생성/로그인 자체 차단; 발표는 localhost 또는 접근 제한된 별도 staging + 독립 DB. NODE_ENV만으로 환경 판정하지 말고 명시적 환경 구분/허용된 DB 확인. 일반 signup의 testuser01 예약 및 충돌 시 중단; 타 계정 덮어쓰기 금지. 테스트 종료 후 삭제/비활성화. 이메일 testuser01@example.invalid (전송 금지). 계정 비밀번호가 약하므로 인터넷 공개 금지. 기존 provider가 4자리 비밀번호를 지원하지 않으면 자체 인증 우회 금지: 격리된 테스트 환경에서만 서버측 별도 정식 credential provider를 검토하고 불가하면 차단사항 보고.
## 4. 데이터 이관
seed/demo-fixture.json은 DB schema adapter에 입력할 중립 JSON. seed/expected-summary.json 검산 결과. 기존 schema와 매핑, schema 변경 최소화. user_id는 실제 생성된 계정 UID로 일괄 부여; 고정 fixture ID는 demo 전용 namespace, 관계 유지. transaction, idempotent upsert, dry run, reset-demo 명령(해당 계정만). DB에 넣고 페이지는 동일한 실제 조회/집계 API 사용. 실제 일반 회원과 격리. 시드 JSON public 복사 금지. 12 sessions, 36 answers/evaluations, 6 STAR cards, 9 questions; 27 재답변 연결. 항공사 ID 기존 config와 일치 확인. 가상 공통 연습 질문, 실제 기출 아님. demo-common-v1은 모의 기준, fixture-not-ai는 AI 평가 아님. score/activeMs는 합성값, 음원 없음; 리포트 화면에서 샘플 기록임을 간단하게 표시하되 로그인 UI에는 아무 표시 없음. 음성 재생 버튼은 음원 없음 상태로 표시, 합성 시간으로 실제 말하기 속도/발음/억양 계산 금지. 실시간 마이크 파형은 실제 녹음 입력에서만. 신규 면접은 실제 녹음·전사·평가 기능 연결, API 미설정이면 정확한 오류/준비 상태. 시드가 실제 AI 평가를 대신하지 않음.
날짜: 기준 2026-12-06 (KST), 30일 범위. 발표 날짜가 변경되면 anchorDate와 실행일 KST의 날짜 차이만큼 session.createdAt, answer.submittedAt, evaluation.evaluatedAt을 동일하게 이동; 세션과 평가 순서 유지, 미래 기록 금지. 원본 파일 변경 금지. 같은 날 반복 seed 시 중복 없음; 기존 신규 연습 기록 삭제 금지(reset 명시 시에만 샘플 삭제). 주간 집계 월요일~다음 월요일, 제출 음성 활성 시간, 재답변 포함, 중복 제거. 기준일 638초=10분 38초, 전체 1914초=31분 54초. 주간 날짜 이동 후에는 재계산, 고정 수치 하드코딩 금지. 최근 평균, 성장 추이는 실제 fixture rows에서 계산. 미검증 기준을 공식 항공사 기준으로 표시하지 말 것.
## 5. 권장 파일 구조 (기존 구조에 맞춤)
```
src/app/(auth)/{layout.tsx,login/page.tsx,signup/page.tsx,forgot-password/page.tsx,reset-password/page.tsx}
src/app/(marketing)/{terms/page.tsx,privacy/page.tsx}
src/components/auth/{AuthShell,LoginForm,SignupWizard,AccountStep,ConsentStep,CompletionStep,PasswordField,ConsentDialog,StepIndicator}.tsx
src/lib/auth/{validation,session,credentials,consent}.ts
src/content/legal.ts
scripts/{seed-demo,reset-demo}.ts
seed/demo-fixture.json
seed/expected-summary.json
legal/consent-draft.md
references/auth-approved.png
public/assets/{backgrounds,brand,icons}/
tests/{auth,consent,demo-seed,metrics,ownership}.test.*
```
## 6. 발표 테스트 시나리오
1. 랜딩 무료로 시작하기 -> 가입 1단계, 잘못된 ID/비밀번호/중복 계정 오류 확인 -> 약관 상세 열람 -> 선택 동의 없이 가입 -> 완료 및 빈 대시보드 -> 로그아웃.
2. 일반 로그인 화면에서 개발 계정 ID/PW 직접 입력 -> 샘플 대시보드(주간 시간, 최근 점수, 추천) -> 면접 기록 12회 -> 질문별 리포트(원문/근거/수정 예시/언어 습관/시간) -> 동일 질문 재답변 비교 -> 경험 카드 6개 -> 성장 차트 7/30일 -> 항공사 선택 및 면접 진행.
3. 실제 신규 음성 녹음/제출/분석(설정된 API가 있을 때), 데이터 저장 및 집계 갱신, 경험 CRUD. API 없으면 마이크 기능과 기존 기록 조회는 검증하고 분석 미연동 표시. 테스트 계정 일반 사용자 권한 확인, 일반 계정에서 다른 사용자 기록 URL/API 접근 403/404 확인.
4. 검수: 가입 필수 동의/선택 미동의, 비밀번호 해시, 틀린 로그인/속도 제한, 직접 경로 접근, 쿠키/로그아웃, 모바일 overflow, 로그인 페이지에서 testuser01 및 발표용 비밀번호 문자열 없음(렌더/번들), production seed 거부, DB 관계·중복·주간 집계, 기존 공개 페이지 회귀. lint/typecheck/test/build 실제 실행. 미실행은 미검증 명시.
## 7. 완료 보고
실제 변경 파일/브랜치, 실행·마이그레이션·시드 명령, 환경변수 이름(비밀값 노출 금지), 테스트 결과, 스크린샷, 시안 차이, 미구현 API·정책, 배포 차단 사항. 설명만 하지 말고 코드 구현. 실제 스택과 DB를 확인하기 전 패키지의 JSON을 완성된 DB migration이라고 간주하지 말 것.
