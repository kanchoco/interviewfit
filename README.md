# InterviewFit 랜딩페이지 (프론트엔드)

비회원용 퍼블릭 랜딩페이지 `/`와 준비 중 페이지(`/how-it-works`, `/pricing`, `/login`, `/signup`, `/terms`, `/privacy`)입니다.
시각 기준은 `references/landing-approved.png`, 구현 명세는 `CLAUDE.md`입니다.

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

## 시안과 다른 점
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
- 인증(로그인/회원가입), 결제, 요금제 확정 후 `/pricing` 구현
- 전문가 검증 운영, 합격생 답변 데이터 확보 및 평가 기준 검증
- 실제 AI 평가, STT, 음성 지표, 꼬리질문
- 이용약관·개인정보처리방침 실제 문서 게시
- 사업자 정보(주소, 사업자번호, 고객센터)는 확정 후 푸터에 추가
