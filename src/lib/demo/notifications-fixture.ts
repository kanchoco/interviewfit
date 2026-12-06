/**
 * 발표용 샘플 알림(seed/notifications.demo.json) → 알림 레코드. 순수 함수 (시드 스크립트·단위 테스트 공용)
 *
 * - fixture의 세션·답변 ID(demo-session-12, demo-answer-036 등)는 학습 샘플과 같은 결정적 UUID로 바꾼다
 * - 시각은 학습 샘플과 같은 이동량을 적용해 평가 완료 시각과 피드백 알림이 어긋나지 않게 한다
 * - 주간 리포트는 이동 뒤 실제 한국 시간 월요일 09:00과 직전 주 월요일로 다시 맞춘다
 * - 미래 시각은 만들지 않는다
 */
import { kstDateKey, kstWeekStart } from "@/domain/metrics";
import type { NotificationTarget, NotificationType, PreferenceType } from "@/lib/notifications/types";
import { demoUuid, type DemoRecords } from "./fixture";

export type NotificationsFixture = {
  schemaVersion: number;
  anchorDateTime: string;
  ownerUsername: string;
  notifications: {
    id: string;
    type: NotificationType;
    title: string;
    message: string;
    createdAt: string;
    readAt: string | null;
    target: Record<string, string>;
    eventKey: string;
  }[];
  expectedUnreadCount: number;
  preferences: Record<PreferenceType, boolean>;
  notices: { id: string; title: string; body: string }[];
};

export type DemoNotification = {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  target: NotificationTarget;
  eventKey: string;
  createdAt: string;
  readAt: string | null;
};
export type DemoNotice = { id: string; kind: "service_notice"; title: string; body: string; publishedAt: string; isDemo: true };

const DAY = 24 * 60 * 60 * 1000;
/** 공지는 계정과 무관한 전역 레코드라 고정 네임스페이스로 ID를 만든다 */
export const demoNoticeId = (fixtureId: string) => demoUuid("notices", fixtureId);

export function buildDemoNotifications(fx: NotificationsFixture, userId: string, records: DemoRecords, now: Date = new Date()) {
  const id = (fixtureId: string) => demoUuid(userId, fixtureId);
  const answerById = new Map(records.answers.map((a) => [a.id, a]));
  const sessionIds = new Set(records.sessions.map((s) => s.id));

  const mapTarget = (t: Record<string, string>): NotificationTarget => {
    switch (t.kind) {
      case "report": {
        const sessionId = id(t.sessionId);
        if (!sessionIds.has(sessionId)) throw new Error(`알림이 가리키는 샘플 세션이 없어요: ${t.sessionId}`);
        // 해당 면접에서 가장 마지막에 제출한 답변 (관련 질문 다시 연습하기)
        const last = records.answers.filter((a) => a.sessionId === sessionId).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0];
        return { kind: "report", sessionId, ...(last ? { answerId: last.id } : {}) };
      }
      case "practice": {
        const answerId = id(t.answerId);
        const answer = answerById.get(answerId);
        if (!answer) throw new Error(`알림이 가리키는 샘플 답변이 없어요: ${t.answerId}`);
        return { kind: "practice", focus: t.focus, answerId, sessionId: answer.sessionId };
      }
      case "progress":
        return { kind: "progress", periodStart: t.periodStart };
      case "notice":
        return { kind: "notice", noticeId: demoNoticeId(t.noticeId) };
      case "setup":
        return { kind: "setup" };
      default:
        throw new Error(`알 수 없는 알림 대상: ${t.kind}`);
    }
  };

  const shift = (iso: string | null) => (iso ? Date.parse(iso) + records.shiftMs : null);
  let rows = fx.notifications.map((n) => {
    let createdMs = shift(n.createdAt)!;
    let readMs = shift(n.readAt);
    let target = mapTarget(n.target);
    if (n.type === "weekly_report") {
      // 이동 뒤 그 주 월요일 09:00 KST, 대상 기간은 직전 주 (지금보다 늦으면 한 주 앞으로)
      let monday = kstWeekStart(new Date(createdMs));
      if (monday.getTime() + 9 * 3600_000 > now.getTime()) monday = new Date(monday.getTime() - 7 * DAY);
      const delta = monday.getTime() + 9 * 3600_000 - createdMs;
      createdMs += delta;
      if (readMs !== null) readMs += delta;
      target = { kind: "progress", periodStart: kstDateKey(new Date(monday.getTime() - 7 * DAY)) };
    }
    return { n, createdMs, readMs, target };
  });

  // 가장 늦은 알림이 지금보다 뒤면 모두 같은 양만큼 당긴다 (순서 유지)
  const latest = Math.max(...rows.map((r) => Math.max(r.createdMs, r.readMs ?? 0)));
  const overflow = latest - (now.getTime() - 30_000);
  if (overflow > 0) rows = rows.map((r) => (r.n.type === "weekly_report" ? r : { ...r, createdMs: r.createdMs - overflow, readMs: r.readMs === null ? null : r.readMs - overflow }));

  const notifications: DemoNotification[] = rows.map(({ n, createdMs, readMs, target }) => ({
    id: id(`notification:${n.id}`),
    userId,
    type: n.type,
    title: n.title,
    message: n.message,
    target,
    eventKey: n.eventKey,
    createdAt: new Date(createdMs).toISOString(),
    readAt: readMs === null ? null : new Date(readMs).toISOString(),
  }));

  const firstNoticeAt = Math.min(...rows.filter((r) => r.n.type === "service_notice").map((r) => r.createdMs), now.getTime());
  const notices: DemoNotice[] = fx.notices.map((x) => ({ id: demoNoticeId(x.id), kind: "service_notice", title: x.title, body: x.body, publishedAt: new Date(firstNoticeAt).toISOString(), isDemo: true }));

  return { notifications, notices, preferences: fx.preferences };
}
