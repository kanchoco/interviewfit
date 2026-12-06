import "server-only";
import { getAirline } from "@/config/airlines";
import { interviewTypes } from "@/config/interview-policy";
import { findWeaknesses, joinEvaluations, weaknessMeta } from "@/domain/insights";
import type { Answer } from "@/domain/interview";
import { formatDuration, kstDateKey, kstWeekStart } from "@/domain/metrics";
import type { Repository } from "@/lib/db";
import { getNotificationStore, type NewNotification, type NotificationStore } from "./store";
import type { NotificationRecord, PreferenceType } from "./types";

/**
 * 알림 생성 (서버 내부 전용). 실제 도메인 상태가 저장된 뒤에만 호출한다.
 * - 수신 설정이 꺼진 유형은 만들지 않는다 (계정 보안은 항상)
 * - (user, eventKey) unique로 같은 이벤트를 두 번 알리지 않는다
 * - 알림 실패가 면접 기록 저장·평가 결과를 되돌리지 않도록 오류는 기록만 하고 삼킨다
 */
export async function createNotification(n: NewNotification, store: NotificationStore | null = getNotificationStore()): Promise<NotificationRecord | null> {
  if (!store) return null;
  try {
    if (n.type !== "account_security") {
      const prefs = await store.getPreferences(n.userId);
      if (!prefs[n.type as PreferenceType]) return null;
    }
    return await store.insert(n);
  } catch (e) {
    console.error("[notifications] 생성 실패", n.type, n.eventKey, e instanceof Error ? e.message : e);
    return null;
  }
}

const DAY = 24 * 60 * 60 * 1000;
const md = (key: string) => `${Number(key.slice(5, 7))}.${Number(key.slice(8, 10))}`;

/** 질문별 최신 시도 */
function latestAttempts(answers: Answer[]): Answer[] {
  const m = new Map<string, Answer>();
  for (const a of answers) {
    const cur = m.get(a.questionId);
    if (!cur || a.attempt > cur.attempt) m.set(a.questionId, a);
  }
  return [...m.values()];
}

/**
 * 면접 피드백 완료 + 반복 훈련 추천.
 * 세션이 완료되었고, 질문별 최신 답변 전부에 AI 평가(점수 포함)가 저장된 경우에만 만든다.
 * 평가 저장 직후와 세션 완료 직후 두 곳에서 호출하므로 어느 쪽이 나중이든 한 번만 생성된다.
 */
export async function notifySessionFeedback(repo: Repository, userId: string, sessionId: string): Promise<void> {
  try {
    const session = await repo.getSession(userId, sessionId);
    if (!session || session.status !== "completed" || session.isSample) return;
    const answers = await repo.listAnswers(userId, { sessionId });
    const latest = latestAttempts(answers);
    if (!latest.length) return;
    const evals = await repo.listEvaluations(userId);
    const evalByAnswer = new Map(evals.map((e) => [e.answerId, e]));
    const ready = latest.every((a) => {
      const ev = evalByAnswer.get(a.id);
      return a.status === "answered" && !!ev && ev.modelVersion !== "rules-only" && ev.result.dimensions.some((d) => d.score !== null);
    });
    if (!ready) return;

    const anchor = [...latest].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
    const airline = getAirline(session.airlineId)?.name ?? "모의";
    const typeLabel = interviewTypes.find((t) => t.id === session.type)?.label ?? "면접";
    await createNotification({
      userId,
      type: "feedback_ready",
      title: "모의면접 피드백이 완료되었어요.",
      message: `${airline} ${typeLabel} 답변 ${latest.length}개의 구조·내용·전달력 분석을 확인해 보세요.`,
      target: { kind: "report", sessionId, answerId: anchor.id },
      eventKey: `feedback:${sessionId}:${anchor.id}`,
    });

    // 이번 면접 평가에서 실제로 확인된 취약점 1개만 추천 (세션·취약점당 1회)
    const items = joinEvaluations(latest, evals.filter((e) => latest.some((a) => a.id === e.answerId)));
    const w = findWeaknesses(items)[0];
    if (!w) return;
    await createNotification({
      userId,
      type: "practice_recommendation",
      title: `반복 훈련 추천: ${weaknessMeta[w.key].label}`,
      message: `${w.reason} ${weaknessMeta[w.key].hint}에 집중해 다시 답변해 보세요.`,
      target: { kind: "practice", focus: w.key, answerId: w.target.id, sessionId },
      eventKey: `practice:${sessionId}:${w.key}`,
    });
  } catch (e) {
    console.error("[notifications] 피드백 알림 처리 실패", e instanceof Error ? e.message : e);
  }
}

/**
 * 주간 학습 리포트: 직전 주(월~일, 한국 시간)에 음성 답변이 있는 사용자에게 한 번.
 * 실제 저장된 음성 답변의 activeMs 합계만 사용한다 (텍스트·취소 제외).
 * Vercel Cron(월요일 09:00 KST)이 /api/cron/weekly-report 를 호출할 때 실행된다.
 */
export async function generateWeeklyReports(repo: Repository, now: Date = new Date(), store: NotificationStore | null = getNotificationStore()) {
  if (!store) return { users: 0, created: 0, periodStart: null as string | null };
  const end = kstWeekStart(now);
  const start = new Date(end.getTime() - 7 * DAY);
  const periodStart = kstDateKey(start);
  const periodEnd = kstDateKey(new Date(end.getTime() - DAY));
  const userIds = await store.listActiveUserIds({ includeDemo: false });
  let created = 0;
  for (const userId of userIds) {
    const answers = await repo.listAnswers(userId);
    const voice = answers.filter((a) => a.mode === "voice" && (a.activeMs ?? 0) > 0 && !a.isSample && Date.parse(a.submittedAt) >= start.getTime() && Date.parse(a.submittedAt) < end.getTime());
    if (!voice.length) continue;
    const ms = voice.reduce((s, a) => s + (a.activeMs ?? 0), 0);
    const n = await createNotification(
      {
        userId,
        type: "weekly_report",
        title: "지난주 학습 리포트가 도착했어요.",
        message: `${md(periodStart)}~${md(periodEnd)} 음성 답변 ${voice.length}개, 연습 시간 ${formatDuration(ms)}을 확인해 보세요.`,
        target: { kind: "progress", periodStart },
        eventKey: `weekly:${periodStart}`,
      },
      store,
    );
    if (n) created++;
  }
  return { users: userIds.length, created, periodStart };
}

/** 운영자 공지·질문 안내 게시 (scripts/publish-notice.ts에서만 호출). 대상: 활성 일반 회원 */
export async function publishNotice(input: { kind: "service_notice" | "question_update"; title: string; body: string; includeDemo?: boolean }, store: NotificationStore | null = getNotificationStore()) {
  if (!store) throw new Error("알림 저장소가 없어요.");
  const notice = await store.createNotice({ kind: input.kind, title: input.title, body: input.body, isDemo: false });
  const userIds = await store.listActiveUserIds({ includeDemo: !!input.includeDemo });
  let created = 0;
  const message = input.body.length > 120 ? `${input.body.slice(0, 118)}…` : input.body;
  for (const userId of userIds) {
    const n = await createNotification({ userId, type: input.kind, title: input.title, message, target: { kind: "notice", noticeId: notice.id }, eventKey: `notice:${notice.id}` }, store);
    if (n) created++;
  }
  return { notice, users: userIds.length, created };
}

/** 계정 보안: 로그인 실패가 제한 횟수에 도달했을 때 (실제 인증 서버 이벤트). 15분 창마다 1회 */
export async function notifyLoginLimited(userId: string, now: Date = new Date()) {
  const window = Math.floor(now.getTime() / (15 * 60 * 1000));
  await createNotification({
    userId,
    type: "account_security",
    title: "로그인 시도가 여러 번 실패했어요.",
    message: "비밀번호가 틀린 로그인 시도가 반복되어 잠시 로그인을 제한했어요. 본인이 아니라면 다른 서비스와 같은 비밀번호를 쓰고 있지 않은지 확인해 주세요.",
    target: { kind: "settings" },
    eventKey: `security:login-limited:${window}`,
  });
}
