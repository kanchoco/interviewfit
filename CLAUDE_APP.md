# InterviewFit Phase 3 — 사용자 학습 플랫폼 구현 명세

## 0. 작업 방식과 우선순위
기존 repository의 package.json, lockfile, src/app, 인증, API, DB, 공통 디자인 토큰과 CLAUDE.md / CLAUDE_ADDON.md를 먼저 확인한다. 기존 공개 페이지(/, /how-it-works, /pricing)를 보존한다. 기존 기술 스택을 우선하며 신규 구조가 필요할 때 Next.js App Router + TypeScript를 사용한다. 불필요한 의존성이나 재설치 금지. 기존 작업 브랜치/변경사항을 확인하고 별도 feat/user-platform 브랜치에서 진행하되 사용자 작업을 reset하거나 강제 push하지 않는다.

최우선: 이 문서의 피드백 수정 → references/app-revised.png → 기존 시안 references/legacy/*.png (세부 레이아웃 참고). 예전 시안의 군말, 횟수 KPI, 과거 항공사명, 임의 점수, 무제한/무료 횟수 표기는 절대 복원하지 않는다. 새 시안의 예시 점수 역시 실데이터가 아니다. 새 시안은 6개 화면의 합성 보드로 세부 화면은 이전 고해상도 시안을 참고하되 수정사항을 우선한다. 사용자 이름 하드코딩 금지. 제품 UI 전체를 PNG로 삽입하지 않는다.

## 1. 제품 범위 및 구현 단계
A. 공통 앱 레이아웃, 모든 페이지, 반응형, 빈 상태, 명시적 데모 모드 및 경험 CRUD. B. 기존 인증/DB 연동, 녹음·전사·평가 API, 실제 기록과 집계, 재답변. C. 전문가 검증·항공사별 검수 데이터·결제는 연동 준비만; 구현되지 않았다면 제공 예정. 실제 API 키나 서비스가 없을 때 성공한 척 하지 말고 필요한 환경변수/차단사항을 보고한다. 데모 모드는 샘플 데이터임을 모든 관련 화면에서 표시, 실제 계정 데이터와 분리한다. 기존 월 9,900원은 기획 가격으로만 표시; 무료 한도 및 결제 정책은 미정.

## 2. 라우트 및 권장 구조
```text
src/
  app/
    (marketing)/                 # 기존 유지
    (auth)/                     # 기존 인증 재사용
    (app)/
      layout.tsx                # AppShell + auth guard
      dashboard/page.tsx
      interview/setup/page.tsx
      interview/[sessionId]/page.tsx
      reports/page.tsx
      reports/[sessionId]/page.tsx
      experiences/page.tsx
      practice/page.tsx
      progress/page.tsx
      settings/page.tsx
      settings/subscription/page.tsx
    api/
      interviews/route.ts
      interviews/[sessionId]/answers/route.ts
      answers/[answerId]/transcribe/route.ts
      answers/[answerId]/evaluate/route.ts
      experiences/route.ts
      experiences/[id]/route.ts
  components/
    app/{AppShell,AppSidebar,AppHeader,PageBanner,MetricCard,EmptyState,ErrorState}.tsx
    interview/{AirlinePicker,InterviewSetup,QuestionPanel,Recorder,AnswerTimer,AudioWaveform,InterviewProgress}.tsx
    reports/{ReportSummary,AnswerTabs,EvidenceHighlight,LanguageHabitPanel,AnswerComparison}.tsx
    experiences/{ExperienceCard,ExperienceForm,ExperienceFilters}.tsx
    progress/{WeeklyDurationChart,ScoreTrend,PracticeRecommendation}.tsx
  config/{airlines,interview-policy}.ts
  domain/{interview,experience,evaluation,metrics}.ts
  lib/{auth,db,storage,ai,validation}/
  content/{questions,rubrics}.ts
  tests/
```
경로는 기존 구조에 맞춰 조정. app route group은 URL에 노출하지 않는다. 기존 public pricing과 settings/subscription 구분. 새 아이콘 파일만 public/assets/icons에 병합. config/airlines.seed.json은 데이터 예시로 가져와 단일 source of truth로 관리.

## 3. 공통 UI
기존 랜딩의 Pretendard 또는 기존 폰트, navy #0B1836, blue #1551C9, action #2469EF, pale #E8F0FC, bg #F7F9FD, white 유지. 앱은 상단 브랜드/계정 영역과 왼쪽 사이드바(홈, 모의면접, 피드백 리포트, 경험 카드, 반복 훈련, 성장 리포트); 기존 앱이 이미 상단 탭이라면 시안과 비교 후 공통 레이아웃 하나로 통일. 데스크톱 사이드바 220~240px, 본문 최대 1440px, 24~32px 패딩, 카드 radius 14px, border #DCE4F0. 모바일은 메뉴 drawer 또는 접근 가능한 접이식 내비, 카드 단일 열, 타이머/녹음 버튼 고정 영역은 콘텐츠 가리지 않게. 모든 클릭 요소 keyboard/focus/aria, 상태를 색만으로 표시하지 않는다. 이모티콘 대신 SVG. 페이지마다 loading/error/empty/ready. 통계는 실제 데이터만 표시; 빈 상태는 '아직 기록이 없습니다' 또는 —. CSS 그래프와 SVG 파형을 구현하되 녹음 전 가짜 실시간 데이터 금지.

## 4. 대시보드
Hero: 개인 이름은 인증 프로필에서만 읽고 없으면 일반 인사. 기존 hero.webp 재사용. 빠른 시작(모의면접, 경험 카드 작성, 최근 피드백), 목표 항공사 변경, 최근 훈련 목록, 반복 취약점, 추천 질문.
KPI: 한 주 인터뷰 연습 누적 시간 / 최근 평균 평가 점수(평가 가능할 때) / 불필요한 언어 습관 / 평균 답변 시간(40~60초 권장). 최근 데이터 없으면 비교값도 —. 이번 주는 Asia/Seoul 월요일 00:00~다음 월요일 00:00. 실제 제출된 음성 답변의 활성 녹음 시간과 해당 주의 재답변을 합산하고, 질문 읽기/대기/일시정지/실패/취소 녹음 제외. 답변 제출 시각으로 주간 귀속, unique answer ID로 중복 제거. 서버 검증된 길이를 사용. 분·초 포맷. 전주 같은 기간과 비교(비교 불가시 미표시). 텍스트 답변 시간은 음성 KPI에서 제외하고 명칭에 설명. 학습 지표는 합격 확률 아님.

## 5. 모의면접 설정
항공사 단일 선택: 대한항공, 아시아나항공, 트리니티항공(구 티웨이항공 검색 alias), 에어프레미아, 제주항공, 진에어, 이스타항공, 에어부산, 에어서울, 에어로케이, 파라타항공. 모두 국내 항공사로 표시, 일괄 LCC 분류하지 않음. 공식 로고 미확보: 공통 plane.svg + 항공사명. 검색/선택, 모바일 1~2열, desktop 3~4열. 지원기업마다 검수된 질문 자료가 없으면 '공통 연습 질문' 표시. 항공사별 실제 기출·인재상·검수 완료라고 주장 금지. 향후 active flag/aliases/source/date/rubric version 지원.
유형: 기본(지원동기/인성), 심화(상황대응/서비스), 맞춤(경험 카드 기반). 질문 수는 내부 MVP 기본 3문항(서비스 이용 한도 아님), 꼬리질문 최대 1개/기본문항(중복 회피). 사용자가 경험 카드 선택 가능, 미등록이어도 진행. 음성 기본, 텍스트 대체. 권장 답변 40~60초; 기본 타이머 안내 60초, 60초 경과 시 자동 종료하지 말고 초과 표시, 기술적 안전 상한 120초로 저장 안내(기획 제안값, 상수 분리). 시작 전 녹음 동의와 마이크 점검.

## 6. 모의면접 진행 및 녹음
진행 상태: created → ready → recording ↔ paused → recorded → uploading → transcribing → evaluating → answered → completed; 실패 시 재시도, 취소/이탈 경고. 질문 번호, 질문 텍스트, 녹음/정지/재생/재녹음/제출, 활성 녹음 초 표시, 40~60초 권장 범위, 실제 음성 파형(Web Audio analyser). 녹음 전에는 정적 placeholder. MediaRecorder.isTypeSupported 기반 MIME 선택, HTTPS/localhost 권한 요청, Safari 대응, 권한 거부 시 텍스트 대체, unmount 시 tracks stop 및 objectURL revoke. 녹음 시작 전 음성 보관·처리 동의. 재녹음은 제출 전 기존 초안 교체, 제출 이후 재답변은 새 answer row. 실전 모드에서는 답변 중 AI 코칭/예상 꼬리질문 숨김. MVP 전사/분석은 제출 후 비동기로 수행, 실시간 AI 분석 문구 금지. 분석 지연 시 상태 표시 및 retry. 동일 idempotency key로 중복 결제/중복 저장 방지.

## 7. 피드백 리포트
종합 평가(구조, 내용, 전달력; 검증 전 연습용 기준 표기), 질문별 탭, 원문, 근거 구절, 좋은 점/개선점, 수정 예시, 동일 질문 재답변 CTA. 시간 40~60초 포함이면 권장, 미만이면 짧음, 초과이면 김. 길이만으로 합격 여부나 내용 점수를 결정하지 않는다. 말하기 속도는 전사된 한국어 글자(공백/문장부호 제외)/활성 발화 또는 녹음 분; 구현에서 분모 명시, 기준 미검증이면 적정/부적정 단정 금지. 실제 음성/전사 없음이면 전달력 측정 불가. 불필요한 언어 습관은 습관어('음', '어', '그', '저기' 등), 불필요 반복, 장황한 연결 표현의 맥락별 후보와 근거·교정 예시; 유의미한 '그', '저' 등은 무조건 감점 금지. 전사에서 지워진 습관어는 측정 불가 가능성을 표시. raw transcript quote는 실제 존재하는 구절인지 검증, 타임스탬프는 전사 API가 반환할 때만 표시. 횟수는 보조 지표일 뿐 KPI 명칭은 '불필요한 언어 습관'으로 통일. 예시 수정 문장은 사용자의 실제 경험만 기반으로 하며 가짜 수치·성과 생성 금지.
평가 JSON 예시 스키마: {rubricVersion, modelVersion, evaluatedAt, dimensions:[{key,score:null|number,reason,evidence:[{quote,startChar,endChar}]}], strengths:[], improvements:[], habits:[{kind,quote,suggestion,confidence}], revisionExample, limitations:[]}. score 0~100 validation; 측정 불가는 null, 총점은 정의된 rubric에 따라 계산(버전 다르면 직접 비교 주의). 실제 평가 근거 없는 AI 판단은 검수 완료라고 표시하지 않는다. 전문가 검토 상태 not_requested/pending/reviewed만 실제 데이터로 제공; 전문가 미연동이면 CTA 비활성 및 제공 예정.

## 8. 경험 카드 / 반복 훈련 / 성장 리포트
경험 카드: 제목, 태그, S(상황), T(과제), A(행동), R(결과), 배운 점(별도), 생성·수정·삭제, 검색, 카드 선택. 원본 경험 보존, AI 제안과 실제 사용자 정보 분리. 삭제 확인 및 소유권 검증. 입력 내용은 명령이 아닌 데이터로 취급.
반복 훈련: 취약점별(언어 습관, 답변 구조, 답변 시간, 경험 구체성) 추천 질문, 같은 question ID로 재답변, 이전/현재 비교(실제 평가와 동일 rubric version일 때), 추천 이유 표시. 완료/횟수 조작 금지. 성장 리포트: 일별/주별 누적 인터뷰 시간, 평균 답변 시간, 습관어/반복 표현 추세(분당 빈도 보조), 평가 점수 추세. 7일/30일/전체 필터; 집계 조건/단위 표시. 표본 부족 시 추세 해석 금지; 데이터 없으면 empty state. 회사별 점수는 기준이 다른 경우 합산 주의.

## 9. 데이터/API/보안
기존 DB 먼저 확인, 신규 테이블 제안: profiles(user_id,target_airline_id), airlines(id,name,aliases,enabled), experiences(id,user_id,title,s,t,a,r,lesson,tags,updated_at), questions(id,airline_id nullable,category,source,verified_at), sessions(id,user_id,airline_id,mode,status,created_at), answers(id,session_id,user_id,question_id,attempt,parent_answer_id,mode,active_ms,submitted_at,audio_key,transcript,status,idempotency_key), evaluations(id,answer_id,rubric_version,model_version,result_json,created_at), consents(user_id,purpose,version,granted_at,revoked_at). DB 마이그레이션은 기존 schema와 reconcile. user_id는 서버 세션에서 확인, 모든 조회/수정/삭제에 소유권/RLS, 비공개 음성 storage 및 단기 signed URL, API secret 서버 전용, 파일 크기/MIME/길이 제한, rate limit, 로그에 음성/원문/개인정보 남기지 않음. 모델 입력은 데이터 구획 및 출력 JSON schema validation, prompt injection 방어. 전문가 열람·데이터셋 재사용·샘플 공개는 각각 별도 옵트인; 기본 미동의. 삭제·동의 철회 경로 마련, 보관 기간은 실제 정책 확정 전 미정 표시. 기존 로그인/회원가입 없으면 인증 구현을 별도 단계로 보고하고 production에서 auth 우회 금지. 클라이언트가 제출한 점수/권한을 신뢰하지 않는다.

## 10. 검수 및 완료 조건
- 모든 라우트, 활성 메뉴, 뒤로가기, 직접 URL 접근, 비로그인 접근, 모바일 메뉴 검증.
- 주간 시간: 월요일 경계, pause, 중복 제출, 텍스트 제외, 0/빈값, 재답변 테스트.
- 답변 시간: 39/40/60/61초 및 음성 없음 테스트. 기존 '군말 횟수' 라벨 검색 제거(과거 문서/레퍼런스 제외).
- 11개 항공사 선택/검색 alias/저장, 선택한 항공사와 실제 질문 metadata 일치.
- 마이크 거부, 재녹음, 업로드/전사/평가 실패, 새로고침, 중복 클릭, 모바일 Safari 확인 가능한 범위에서 검수.
- 경험 CRUD/소유권, 원문 근거 일치, 리포트 재답변 비교, 빈 상태, 데모 라벨.
- viewport 1440/1024/390px, 키보드 조작, 대비, overflow, 기존 공개 3페이지 회귀.
- package scripts에 맞춰 lint/typecheck/test/build 실행. 테스트할 수 없는 항목은 미검증 명시. 커밋 전 변경 목록/실행법/환경변수/마이그레이션/실제 vs 데모/시안 차이/미구현 사항 보고. 실제 코드 생성·수정이 결과이며 설명만으로 완료하지 않는다.
