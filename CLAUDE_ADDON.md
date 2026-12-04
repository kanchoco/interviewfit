# InterviewFit — Phase 2: 이용 방법 및 요금제

## 목표 및 선행 조건
기존 랜딩페이지 구현을 유지하며 `/how-it-works`, `/pricing`을 실제 반응형 공개 페이지로 완성한다. 기존 CLAUDE.md의 디자인 토큰, 접근성, 콘텐츠 사실성 원칙을 상속한다. 이 문서는 두 경로의 준비 중 화면을 실제 소개 페이지로 교체하는 부분에 한해 기존 명세보다 우선한다. 기존 저장소와 lockfile, 라우팅, 공통 헤더·푸터, CSS를 먼저 조사하고 중복 구현하지 않는다. 신규 저장소를 만들거나 랜딩을 재설계하지 않는다.

## 입력 자료 및 에셋
- `references/how-it-works.png`, `references/pricing.png`: 각각 데스크톱·태블릿·모바일 구성 참고용. 콜라주 전체를 페이지에 표시하지 않는다. 기기별 프레임, 외곽 라벨도 실제 UI에 포함하지 않는다.
- 추가 `public/assets/icons/plane.svg`, `building.svg`: 각각 항공사 맞춤 면접 단계, 기관/대학 카드에 사용.
- 추가 `public/assets/previews/interview-avatar.webp`: 가상의 인물 이미지. 이용 방법 hero의 노트북 제품 미리보기 내부에만 사용한다. '화면 예시 · AI 생성 이미지' 문구는 표시하지 않는다. 실제 면접관/합격생/영상 기능으로 소개하지 않는다. 사진은 장식으로 처리해 alt="".
- 기존 `public/assets/backgrounds/hero.webp`, `cta.webp`, `brand/mark.svg`, `brand/mark-white.svg`, icons/user.svg, chart.svg, refresh.svg, check.svg, arrow-right.svg, chevron-down.svg, infinity.svg, mic.svg, menu.svg 등 재사용. 원격 이미지나 항공사 공식 로고 불필요.
- 노트북 외형, 차트, 파형, 카드, 진행 표시, 아이콘 컨테이너는 HTML/CSS/SVG로 구현. 이미지에서 UI 텍스트를 잘라 쓰지 않는다.

## 공통 디자인
기존 헤더/푸터/CTA를 공유한다. 헤더 링크 `/`, `/how-it-works`, `/pricing`, `/login`, `/signup`; 현재 메뉴 aria-current=page 및 블루 강조. 기존 가입 경로가 다르면 실제 경로를 사용. 헤더와 hero가 자연스럽게 연결되도록 하고, 모바일 메뉴는 키보드/ESC/포커스 복귀 지원. 네이비 #0B1836, 브랜드 #1551C9, 연한 블루 #E8F0FC, 배경 #FFFFFF/#F7F9FD, 보조 #475569, 테두리 #DCE5F2. 최대 폭 1200px, desktop 여백 40px, mobile 20px, 카드 radius 14–18px. 기존 Pretendard 설정 재사용(없으면 Noto Sans KR/system fallback). h1 desktop 48–56px, mobile 30–36px, h2 30–36px, body 16–18px. 과도한 그림자 금지. CTA 버튼 높이 최소 48px. 콘텐츠에 맞춰 높이를 결정하고 시안 비율을 강제하지 않는다.

## /how-it-works
1. Hero: '이용 방법' eyebrow, H1 '나만의 AI 승무원 면접 코치', 본문 '가입부터 면접 연습, 피드백, 반복 훈련까지 인터뷰핏으로 쉽고 체계적으로 준비할 수 있어요.' 왼쪽 카피, 오른쪽 노트북형 미리보기. 배경 hero.webp. 무료로 시작하기 → /signup, 서비스 소개 보기 → /. 미리보기는 좌측 작은 사이드바, 중앙 인물 사진·질문·파형·마이크, 우측 답변 분석 카드. 정적 예시이며 녹음/카메라 권한 요청 금지. 수치 대신 구조/내용/전달력과 정성적 개선 항목 표시.
2. H2 '이용 흐름, 이렇게 진행돼요.' 4단계 카드와 화살표: 회원가입 및 초기 설정(user), 맞춤 질문으로 모의면접(plane), 음성·답변 분석(chart), 개선 피드백과 반복 훈련(refresh). 단계 카드 링크는 각 상세 섹션 anchor. 모바일에서는 세로 리스트.
3. 상세 4개 행: 번호·설명 / 실제 HTML 미리보기 / 체크 목록. ① 목표 항공사·직무·준비 상황 선택, 경험 카드는 선택 등록 가능(STAR: 상황·과제·행동·결과). ② 항공사 맞춤 질문, 시간 제한, 꼬리질문, 음성 또는 텍스트 답변 예시. ③ 답변 시간·말 속도·습관어, 구조·내용·전달력 분석 예시. ④ 감점 사유·근거 구절·개선 방향·재답변 비교. 실제 미구현 기능에는 제공 예정 표시. 미리보기에 '화면 예시' 배지는 표시하지 않는다. 실제 전문가 개별 코멘트는 별도 제공 예정으로 표시. 점수·시간 등 가상 UI 값은 실제 성과가 아닌 예시로 명시하거나 생략.
4. 하단 공통 CTA: '지금, 인터뷰핏으로 면접 준비를 시작하세요.' 무료로 시작하기 → /signup. cta.webp 위 대비 확보.
5. Desktop 2열 hero/4열 단계/3열 상세 행; tablet 상세 행 2열(체크 목록 아래), mobile 카피→미리보기→체크 목록 1열. 제품 미리보기는 좁은 화면에서 재배치하거나 간결한 구성 사용, 강제 축소로 글자를 읽기 어렵게 만들지 않는다.

## /pricing
1. Hero: '필요한 만큼, 부담 없이 시작하세요.' 설명 '인터뷰핏은 승무원 면접 준비에 꼭 필요한 기능을 하나의 구독으로 제공합니다.' 배경 hero.webp, 좌측 텍스트, 우측 날개.
2. '인터뷰핏 요금제' 3카드: 무료 시작(무료 체험 제공 예정, 범위/횟수 미정), 월 구독(월 9,900원, 결제 오픈 전에는 제공 예정. 가격 옆에 '기획 중인 가격' 같은 안내 문구는 넣지 않는다), 전문가 코칭(별도 제공 예정, 가격/횟수 미정). 월 구독 카드만 블루 테두리로 강조한다. '추천' 같은 일반 라벨은 사용 가능하며, 실제 근거 없는 후기·인기·이용자 수 같은 허위 지표는 만들지 않는다. 월 구독 기능: 항공사 맞춤 모의면접, 답변 구조·내용·전달력 분석, 피드백 리포트, 경험 카드. 이용 한도 미확정이므로 무제한을 확정 혜택으로 표시하지 않는다. 결제 미연동 시 '구독 시작하기' 대신 '출시 예정' 상태 또는 실제 가입 페이지로 연결하는 '무료로 시작하기' 사용. 허위 결제 완료 금지.
3. 연한 블루 안내 바: '다양한 이용 옵션도 준비 중이에요.' 단기 이용권 및 기관·대학 라이선스(가격 및 제공 범위 미정). 일시정지 정책도 검토 중이며 확정된 권리로 표시하지 않는다. 기관 아이콘 building.svg는 전문가 카드보다 기관 안내 영역에 사용해 의미를 일치시켜도 된다.
4. FAQ 접근 가능한 accordion: '월 구독에는 어떤 기능이 포함되나요?' → 예정 기능과 가격 안내; '무료로 체험할 수 있나요?' → 무료 체험 예정, 횟수 및 범위 미정; '전문가 코칭은 언제 이용할 수 있나요?' → 전문가 검증/코칭 체계 준비 중, 일정 미정; '구독은 언제든지 해지할 수 있나요?' → 결제 및 해지 정책 확정 후 안내. 임의 환불/갱신 약관 금지. details/summary 또는 button aria-expanded + 연결된 panel ID. 모바일에서도 터치 가능.
5. CTA '지금, 인터뷰핏을 시작해보세요.' 기존 배경과 footer 재사용. Desktop 3열 카드, tablet/mobile 단일 열로 전환. 가격 카드가 가장 눈에 띄되 다른 카드가 클릭 가능한 것처럼 보이면서 무반응인 상태 금지.

## 제안 파일 구조 (기존 프로젝트에 맞춰 조정)
```text
src/app/(marketing)/how-it-works/page.tsx
src/app/(marketing)/pricing/page.tsx
src/components/marketing/HowItWorksHero.tsx
src/components/marketing/ProcessSteps.tsx
src/components/marketing/ProcessDetail.tsx
src/components/marketing/previews/LaptopInterviewPreview.tsx
src/components/marketing/previews/OnboardingPreview.tsx
src/components/marketing/previews/VoicePracticePreview.tsx (기존 재사용)
src/components/marketing/previews/FeedbackPreview.tsx (기존 재사용)
src/components/marketing/PricingHero.tsx
src/components/marketing/PricingPlans.tsx
src/components/marketing/PricingFAQ.tsx
src/content/how-it-works.ts
src/content/pricing.ts
```
SiteHeader, FinalCTA, SiteFooter, 디자인 토큰 및 UI primitive 공유. 콘텐츠는 타입 지정된 배열로 분리. 정적 섹션 Server Component, 필요한 FAQ/메뉴만 Client Component. 기존 preview 컴포넌트 props 확장 시 랜딩 회귀 테스트.

## 검수 및 완료 조건
- 1440/1200/1024/768/390/320px에서 가로 overflow, 텍스트 잘림, 카드 겹침 없음. 브라우저 줌 200%도 확인.
- 두 경로 직접 접근 및 헤더 왕복 이동, CTA 경로, 단계 앵커, FAQ 키보드 조작 검증. 기존 `/` 디자인 회귀 확인.
- 이미지 local path, width/height 또는 aspect-ratio로 CLS 방지. hero 우선 로딩, 비핵심 이미지 lazy. reduced-motion 존중, 명도 대비 및 포커스 확인.
- 통계·후기·합격률·전문가 신원·검수 완료·결제 성공·무제한 한도 임의 생성 금지. 아직 기능이 없는 경우 정적 미리보기로 보여주고, 필요한 곳에 제공 예정을 표시한다. 랜딩 패키지의 약관/로그인 준비 중 정책 유지.
- 기존 프로젝트 lint/typecheck/build/test 실행. 가능하면 Playwright로 desktop/tablet/mobile 스크린샷 저장 및 레퍼런스 비교. 테스트 도구가 없으면 제한 명시하고 실제 실행 가능한 검증만 보고.
- 구현 계획만 제시하지 말고 실제 파일 수정. 완료 보고에 변경 파일, 재사용/추가 에셋, 실행 명령, 검증 결과, 시안과 차이 및 미확정 정책 목록 포함.
