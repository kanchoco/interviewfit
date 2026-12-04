# InterviewFit 퍼블릭 페이지 (프론트엔드)

| 경로 | 상태 | 명세 / 시안 |
|---|---|---|
| `/` | 랜딩페이지 | `CLAUDE.md`, `references/landing-approved.png` |
| `/how-it-works` | 이용 방법 | `CLAUDE_ADDON.md`, `references/how-it-works.png` |
| `/pricing` | 요금제 | `CLAUDE_ADDON.md`, `references/pricing.png` |
| `/login`, `/signup`, `/terms`, `/privacy` | 준비 중 화면 | `CLAUDE.md` |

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
- AI 생성 인물(`public/assets/previews/interview-avatar.webp`)은 이용 방법 히어로의 노트북 미리보기에만 사용하고 "화면 예시 · AI 생성 이미지"로 표시

### Phase 2 시안과 다른 점
| 항목 | 시안 | 구현 | 이유 |
|---|---|---|---|
| 분석 카드 점수 | 76점, 82/74/72 | 종합 "양호", 항목별 양호/보완 | 실제 성과로 오인 방지 |
| 질문 칩 | 대한항공 · 객실승무원 | 항공사별 질문 · 객실승무원 / 국내 항공사 | 항공사 상표 미사용 |
| 월 구독 라벨 | 추천 | 기획 가격 | 검증 불가 문구 금지 |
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
