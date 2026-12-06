# InterviewFit Phase 5 — 알림 시스템 구현 명세

## 0. 목표 및 우선순위
기존 서비스의 헤더 알림 아이콘을 실제 기능으로 연결한다. 기존 Next.js/인증/DB/라우팅을 먼저 조사하고 재사용한다. `references/notifications-approved.png`는 디자인 참고 시안이며 통째로 삽입하지 않는다. 기존 디자인 토큰, AppShell, 공통 UI를 유지한다. 실제 저장소와 데이터베이스는 이 패키지 제작 단계에서 확인하지 않았으므로 아래 이름은 제안 계약이며 기존 스키마에 맞춰 조정한다.

MVP는 로그인 사용자 앱 내 알림, 읽음 상태, 상세/딥링크, 수신 설정, 피드백 생성 및 추천 이벤트, 발표용 seed다. 주간 스케줄은 실제 스케줄러가 구성된 경우에만 활성화한다. 이메일/웹 푸시/새 기기 탐지 등은 실제 기반이 없으면 제공 예정으로 표시하고 가짜 이벤트를 생성하지 않는다. 기존 기능에 손대지 않고 개발 브랜치에서 작업한다.

## 1. 화면 및 인터랙션
- 헤더: 기존 벨 버튼 재사용, unread count 1~99 및 99+; 0이면 배지 숨김. 접근성 레이블에 실제 읽지 않은 수 표시. 로그인 전 노출 금지. 드롭다운을 열어도 읽음 처리하지 않는다.
- 드롭다운: 데스크톱 우측 정렬 폭 360~400px, 최대 높이 480px, 최근 5건 최신순, 각 행 아이콘/제목/2줄 요약/상대시간/읽지 않음 점. 상단 제목과 모두 읽음, 하단 모든 알림 보기. 외부 클릭/Esc 닫기, 키보드 이동과 포커스 복귀. 모바일은 전체 알림함 이동 또는 접근 가능한 bottom sheet. 기존 헤더를 중복 구현하지 않는다.
- `/notifications`: 전체/학습/피드백/서비스 탭, 읽지 않은 알림 필터, 최신순 및 페이지네이션(20건), 모두 읽음, 설정 링크. 학습=weekly_report, practice_recommendation, question_update; 피드백=feedback_ready; 서비스=service_notice, account_security. 새로고침 후 필터 유지 가능. 로딩 skeleton, 빈 상태(아직 알림이 없어요), 오류/재시도, 끝 상태 제공.
- `/notifications/[id]`: 아이콘, 제목, 절대 날짜(KST), 본문, 관련 화면 CTA. 소유권 확인 후 상세 화면 표시 및 읽음 처리. 이전 화면 복귀. 피드백은 리포트 보기, 연결 답변 존재 시 해당 질문 다시 연습. 삭제된 리포트나 권한 없는 대상은 CTA 비활성화 및 안내. 공지 내용은 DB 본문 사용.
- `/settings/notifications`: 앱 내 수신 설정(피드백, 주간 리포트, 반복 훈련, 질문 안내, 일반 공지). 기본 켜짐은 제안값. 필수 보안 알림은 실제 보안 이벤트 기반일 경우 별도 설명 및 유지. 이메일/푸시 미구현 시 활성 토글 금지. 저장 성공/실패 상태 제공. 설정은 미래 알림에만 적용, 기존 알림 삭제하지 않음.
- 화면 스타일: 기존 Pretendard/네이비 #0B1836/블루 #1551C9/연한 블루 #E8F0FC 유지. 화이트 카드, border #DCE4F0, radius 12~16px, 16px 패딩, 아이콘 20~24px, 행 최소 64px, 본문 14px, 제목 14~16px. 읽지 않음은 연한 배경+점+텍스트 접근성으로 표시. 배지 외 과도한 색상 금지. 별도 사진 배경 불필요. `public/assets/icons/notifications/` SVG 12종 사용 또는 기존 동등 아이콘 재사용.

## 2. 이벤트 및 기능 플로우
사용자 행동 또는 승인된 서버 이벤트 → 실제 도메인 상태 저장 성공 → 이벤트 식별자 생성 → 수신 설정 검사 → 알림 insert (unique event key) → 소유자에게 unread/list 갱신 → 클릭 시 readAt 기록 → 허용된 내부 경로 이동. 실패 시 재시도, 동일 이벤트 중복 방지. 가능하면 트랜잭션 outbox 활용. 알림 오류로 면접 기록 저장을 롤백하거나 평가 성공을 위조하지 않는다.

| type | 생성 조건 | 목적지 |
|---|---|---|
| feedback_ready | 세션 완료 및 필요한 평가 모두 영구 저장 성공 | /reports/{sessionId} |
| weekly_report | KST 월요일 오전 9시, 직전 월~일 제출 음성 답변이 있는 사용자에 한 번 | /progress (직전 주 필터) |
| practice_recommendation | 저장된 평가에서 명시적 취약점이 있고 실제 연습 대상이 준비됨, 세션당 동일 focus 1회 | /practice (focus, answerId) |
| question_update | 관리자가 검증된 질문을 공개하고 대상자 설정 충족 | /interview/setup |
| service_notice | 관리자가 공지 게시, 해당 사용자 대상 | /notifications/{id} |
| account_security | 신뢰할 수 있는 인증 서버 보안 이벤트(미구현 시 비활성) | /settings 또는 보안 화면 |

질문 업데이트를 실제 기출이라고 허위 표시하지 않는다. 면접 종료만으로 평가 완료 알림을 생성하지 않는다. 40~60초는 권장 시간이며 강제 감점하지 않는다. 주간 리포트는 실제 저장된 음성 답변 activeMs 합계(대기·취소 제외), 주간 범위 Asia/Seoul 기준; 텍스트 답변은 음성 시간 집계 제외. 분석 실패 시 완료 알림을 보내지 않고 기존 평가 상태에서 재시도 안내. 추천은 실제 근거와 연결하고 무근거 성장률/점수/알림을 만들지 않는다.

## 3. 데이터 모델 및 API
기존 DB에 맞는 마이그레이션 작성. notifications: id(UUID), user_id(FK), type(enum), title, message, target(json or typed FK), event_key, created_at(timestamptz), read_at(nullable), is_demo(default false). UNIQUE(user_id,event_key), INDEX(user_id,created_at DESC,id DESC), unread 부분 인덱스 또는 동등 구현. preferences: user_id PK, 각 수신 여부, updated_at. notices가 이미 있으면 재사용. 알림 제목/본문에 민감한 답변 원문, 이메일, 비밀번호, 음성 URL 금지. 권장 보존 기간은 90일(운영 정책 확정 후 활성화), 계정 삭제 정책과 연계.

API 또는 Server Actions 계약:
- GET /api/notifications?category=&unread=&cursor=&limit=20 → items,nextCursor,unreadCount (전체 카테고리 기준)
- GET /api/notifications/unread-count → count
- GET /api/notifications/{id} → 소유자 상세
- PATCH /api/notifications/{id}/read → id,readAt,unreadCount; 이미 읽음은 멱등
- POST /api/notifications/read-all → 현재 사용자에 한해 요청 시점까지의 읽지 않은 기록만 처리, count 반환
- GET/PATCH /api/notifications/preferences → 설정 조회/검증/저장
- 생성은 내부 서버 서비스만 호출, 일반 클라이언트에 임의 알림 생성 API 공개 금지.

모든 쿼리는 서버 세션 user_id를 사용하며 body/query의 사용자 ID를 신뢰하지 않는다. RLS 사용 시 SELECT/UPDATE 정책과 서버 권한 분리, 임의 type/title/target 변경 차단. CSRF 및 rate limiting은 기존 인증 방식에 맞춤. 대상 경로는 target.kind를 서버 allowlist로 매핑하고 실제 소유권 검사; 외부 URL, javascript: 금지. 로그인 종료 시 캐시/구독 초기화. 알림 텍스트는 escape 처리.

## 4. 상태 동기화
기존 query/state 도구 재사용. 헤더와 전체 목록에서 동일 query key 사용, 읽음 성공 시 모든 관련 캐시 갱신. optimistic update는 실패 시 복구. MVP는 30초 polling(화면 visible 및 로그인 시에만), 창 포커스/면접 완료/읽음 후 재조회. 기존 realtime 기반이 있다면 사용자별 구독 및 해제 구현. polling을 실시간 푸시라고 홍보하지 않는다. 모두 읽음의 동시 생성 경합 시 새 알림 유지. 목록 cursor는 created_at+id 기반으로 안정 정렬.

## 5. 발표용 seed
`seed/notifications.demo.json`은 Phase 4 `seed/demo-fixture.json`의 세션/답변 ID를 실제로 참조하는 합성 데이터 7건(미확인 4건)이다. 기존 seed 실행 후 실제 DB 사용자/세션/답변 ID 매핑을 사용해 삽입한다. 기존 testuser01 전용, 다른 계정에 노출 금지. 서버의 개발/비공개 발표 환경 플래그를 요구하고 공개 운영 환경에서는 seed 실행 거부. 동일 event_key upsert로 중복 방지. 실제 샘플 공지/평가를 주장하지 않는다. 날짜를 이동할 경우 기존 학습 fixture와 같은 날짜 이동 규칙 적용: evaluatedAt과 feedback 알림 동기화, 주간 periodStart/End는 실제 KST 월요일 경계에 맞춰 재계산, 과거 데이터만 생성. 초기화는 demo 알림과 demo 설정만 대상으로 하며 일반 회원 및 신규 실제 기록을 삭제하지 않는다. 사용자 화면에 테스트 계정 로그인 정보나 전용 버튼을 표시하지 않는다. 시연은 정상 로그인 경로로 진행한다.

## 6. 제안 파일 구조
```
src/app/(app)/notifications/page.tsx
src/app/(app)/notifications/[id]/page.tsx
src/app/(app)/settings/notifications/page.tsx
src/components/notifications/{NotificationBell,NotificationPopover,NotificationList,NotificationItem,NotificationPreferences,NotificationDetail}.tsx
src/lib/notifications/{service,events,repository,types,target-resolver,queries}.ts
src/app/api/notifications/...
scripts/seed-notifications.ts
scripts/reset-demo-notifications.ts
seed/notifications.demo.json
public/assets/icons/notifications/*.svg
references/notifications-approved.png
```
기존 AppShell과 API/DB 구조가 다르면 그 구조에 맞춰 병합하고 중복 컴포넌트를 만들지 않는다.

## 7. 검수 및 시연
1. 테스트 계정 로그인 → 배지 4개, 드롭다운 최근 5개 → 열기만 하면 수 유지.
2. 미확인 피드백 클릭 → 실제 연결 리포트 접근, 배지 3개 → 새로고침/다른 탭에서도 유지.
3. 전체 목록 7건 및 카테고리 필터 확인 → 모두 읽음 → 배지 숨김. 다른 사용자 알림 불변.
4. 수신 설정 끄기 → 신규 해당 알림 생성 차단, 기존 기록 유지. 다시 활성화.
5. 새 모의면접 평가를 실제 완료 → 새 알림 한 건 생성 및 리포트 이동. API 미연동이면 미구현으로 보고, 샘플 성공으로 대체하지 않는다.
6. 주간 job 중복 실행, 이벤트 재전송, 날짜 경계, 타 사용자 ID 접근(403/404), 세션 만료, 목록 오류, 대상 삭제, 동시 read-all, 모바일 360px 및 키보드 접근성 테스트.
7. 기존 랜딩·인증·학습 기능 회귀 테스트, TypeScript/lint/build 실행. 실제 성공/실패 및 미실행 항목 구분.

## 8. 최종 보고
계획만 쓰지 말고 실제 프로젝트 파일 수정. 변경 목록, 마이그레이션/seed/reset/스케줄러 실행 방법, 필요한 환경변수(비밀값 제외), UI 스크린샷, 테스트 결과, 미연동 기능을 보고한다. 실제 GitHub 푸시는 기존 작업 방식 및 사용자 권한에 따라 진행한다.
