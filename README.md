# InterviewFit 인터뷰핏

**나만의 AI 승무원 면접 코치**

인터뷰핏은 국내 항공사 객실승무원을 준비하는 취업준비생을 위한 AI 기반 면접 연습 플랫폼입니다. 학원이나 스터디에 참여할 시간이 부족해도 언제 어디서나 실전처럼 답변을 녹음하고, 내 답변에서 무엇이 부족한지와 어떻게 고치면 좋은지 구체적으로 확인할 수 있습니다.

🔗 **서비스 바로가기: https://interviewfit-omega.vercel.app**

![인터뷰핏 랜딩 페이지](docs/images/landing.png)

---

## 페이지 바로가기

### 서비스 소개
| 페이지 | 링크 | 설명 |
|---|---|---|
| 홈 | [interviewfit-omega.vercel.app](https://interviewfit-omega.vercel.app/) | 서비스 소개와 다섯 가지 핵심 기능 |
| 이용 방법 | [/how-it-works](https://interviewfit-omega.vercel.app/how-it-works) | 가입부터 피드백 확인까지의 연습 흐름 |
| 요금제 | [/pricing](https://interviewfit-omega.vercel.app/pricing) | 무료 체험과 월 구독 안내 |
| 회원가입 | [/signup](https://interviewfit-omega.vercel.app/signup) | 계정 정보 → 약관 동의 → 가입 완료 |
| 로그인 | [/login](https://interviewfit-omega.vercel.app/login) | 이메일 또는 아이디로 로그인 |
| 이용약관 | [/terms](https://interviewfit-omega.vercel.app/terms) | 서비스 이용약관 |
| 개인정보처리방침 | [/privacy](https://interviewfit-omega.vercel.app/privacy) | 수집 항목, 보관 기간, 처리 위탁 |

### 학습 플랫폼 (로그인 후)
| 페이지 | 링크 | 설명 |
|---|---|---|
| 대시보드 | [/dashboard](https://interviewfit-omega.vercel.app/dashboard) | 이번 주 연습 시간, 최근 점수, 언어 습관, 답변 시간, 추천 질문 |
| 모의면접 | [/interview/setup](https://interviewfit-omega.vercel.app/interview/setup) | 항공사·면접 유형 선택, 마이크 점검 후 녹음 연습 |
| 피드백 리포트 | [/reports](https://interviewfit-omega.vercel.app/reports) | 지난 면접 기록과 질문별 상세 피드백 |
| 경험 카드 | [/experiences](https://interviewfit-omega.vercel.app/experiences) | STAR 구조로 내 경험 정리 |
| 반복 훈련 | [/practice](https://interviewfit-omega.vercel.app/practice) | 취약점 기반 추천 질문 다시 답하기 |
| 성장 리포트 | [/progress](https://interviewfit-omega.vercel.app/progress) | 7일·30일·전체 기간별 변화 추이 |
| 알림 | [/notifications](https://interviewfit-omega.vercel.app/notifications) | 피드백 완료, 주간 리포트, 반복 훈련 추천, 공지 |
| 설정 | [/settings](https://interviewfit-omega.vercel.app/settings) | 목표 항공사, 동의 관리, 데이터 삭제, 회원 탈퇴 |
| 알림 설정 | [/settings/notifications](https://interviewfit-omega.vercel.app/settings/notifications) | 알림 유형별 수신 여부 |
| 구독 관리 | [/settings/subscription](https://interviewfit-omega.vercel.app/settings/subscription) | 구독 상태 확인 |

---

## 핵심 기능

### 1. 실전형 음성 모의면접
대한항공, 아시아나항공, 제주항공, 진에어 등 국내 11개 항공사 중 목표 항공사를 고르고 기본·심화·맞춤 면접을 선택해 연습합니다. 질문을 보고 실제 면접처럼 답변을 녹음하면 실시간 파형과 타이머가 표시되고, 권장 답변 시간(40~60초)을 기준으로 내 답변 길이를 확인할 수 있습니다. 상황에 따라 꼬리질문이 이어집니다.

![모의면접 설정](docs/images/interview-setup.png)

### 2. AI 답변 분석과 구체적인 피드백
제출한 음성은 전사된 뒤 답변 구조, 내용 적합성, 전달력 세 가지 기준으로 평가됩니다. 단순한 점수에 그치지 않고 점수의 근거가 된 답변 구절, 잘한 점과 보완할 점, 수정 예시까지 함께 보여 줍니다. "음", "어" 같은 불필요한 언어 습관도 답변 속 위치와 함께 표시합니다.

### 3. 이전 답변과 재답변 비교
같은 질문에 다시 답하면 이전 답변과 나란히 비교할 수 있습니다. 답변 시간, 언어 습관, 점수가 어떻게 달라졌는지 한눈에 확인하며 반복 훈련의 효과를 볼 수 있습니다.

![피드백 리포트](docs/images/report.png)

### 4. 나만의 경험 카드
아르바이트, 봉사활동, 팀 프로젝트 같은 개인 경험을 상황(S)·과제(T)·행동(A)·결과(R) 구조로 정리합니다. 정리한 경험 카드는 맞춤 면접에서 내 경험을 바탕으로 한 질문으로 이어져, 정형화된 모범 답안이 아닌 나만의 답변을 만들 수 있습니다.

### 5. 학습 현황과 성장 리포트
대시보드에서 이번 주(월요일부터, 한국 시간) 음성 답변 누적 연습 시간, 최근 평균 점수, 언어 습관, 평균 답변 시간을 확인합니다. 성장 리포트에서는 기간별 연습 시간, 답변 시간 분포, 점수와 언어 습관 추이를 그래프로 보여 주고, 기록에서 찾은 취약점을 바탕으로 다시 연습할 질문을 추천합니다.

![대시보드](docs/images/dashboard.png)

![성장 리포트](docs/images/progress.png)

### 6. 알림
면접의 AI 분석이 끝나면 피드백 완료 알림을, 평가에서 취약점이 보이면 반복 훈련 추천 알림을 보내 드립니다. 매주 월요일에는 지난주 학습 리포트를 알려 드리고, 운영 공지와 계정 보안 알림도 한곳에서 확인할 수 있습니다. 알림을 누르면 해당 리포트나 연습 화면으로 바로 이동하며, 받고 싶은 알림 종류는 설정에서 고를 수 있습니다.

![알림](docs/images/notifications.png)

---

## 회원가입과 개인정보

![회원가입](docs/images/signup.png)

- 이메일, 아이디, 비밀번호만으로 가입하며 이름·전화번호·생년월일은 받지 않습니다.
- 비밀번호는 안전한 해시로만 저장하고, 로그인 상태 유지 여부를 직접 고를 수 있습니다.
- 필수 약관(이용약관, 개인정보 수집·이용)과 선택 약관(마케팅 수신)을 나누어 받으며, 선택 약관에 동의하지 않아도 가입할 수 있습니다.
- 음성 녹음과 AI 분석에 대한 동의는 모의면접을 처음 시작할 때 따로 받습니다.
- 설정에서 연습 데이터 전체 삭제와 회원 탈퇴를 언제든 할 수 있습니다.

---

## 기술 스택

| 구분 | 사용 기술 |
|---|---|
| 프론트엔드 | Next.js 15 (App Router), React 19, TypeScript, CSS Modules, Pretendard |
| 백엔드 | Next.js Route Handlers, 자체 인증(scrypt 해시, DB 세션) |
| 데이터베이스·저장소 | Supabase (PostgreSQL, Storage) |
| AI | Groq: whisper-large-v3 (음성 전사), gpt-oss-120b (답변 평가) |
| 배포 | Vercel (싱가포르 리전), Vercel Cron (주간 리포트) |
| 테스트 | Playwright (단위·E2E), 통합 테스트(tsx) |

---

## 로컬 실행

```bash
npm install
cp .env.example .env.local   # Supabase, Groq 등 값 입력
npm run dev                  # http://localhost:3000
```

데이터베이스 마이그레이션, 환경변수, 테스트 방법 등 개발 상세 문서는 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)와 [supabase/README.md](supabase/README.md)에 정리되어 있습니다.

---

## 안내

- AI 분석은 연습을 위한 참고 정보이며, 실제 항공사 채용 평가나 합격을 보장하지 않습니다.
- 면접 질문은 인터뷰핏 공통 연습 질문이며 실제 기출 질문이 아닙니다.
- 면접관 출신 전문가 검토, 결제, 이메일·웹 푸시 알림은 제공 예정 기능입니다.
