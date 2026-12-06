/**
 * 알림 도메인 타입 (클라이언트·서버 공용, 순수 모듈)
 */

export const notificationTypes = ["feedback_ready", "weekly_report", "practice_recommendation", "question_update", "service_notice", "account_security"] as const;
export type NotificationType = (typeof notificationTypes)[number];

export const notificationCategories = ["all", "learning", "feedback", "service"] as const;
export type NotificationCategory = (typeof notificationCategories)[number];

export const categoryLabels: Record<NotificationCategory, string> = { all: "전체", learning: "학습", feedback: "피드백", service: "서비스" };

/** 카테고리 → 유형 (명세: 학습=주간·추천·질문, 피드백=피드백, 서비스=공지·보안) */
export const categoryTypes: Record<Exclude<NotificationCategory, "all">, NotificationType[]> = {
  learning: ["weekly_report", "practice_recommendation", "question_update"],
  feedback: ["feedback_ready"],
  service: ["service_notice", "account_security"],
};

export const typeLabels: Record<NotificationType, string> = {
  feedback_ready: "면접 피드백",
  weekly_report: "학습 리포트",
  practice_recommendation: "반복 훈련 추천",
  question_update: "질문 안내",
  service_notice: "서비스 안내",
  account_security: "계정 보안",
};

/** 알림 전용 아이콘 (public/assets/icons/notifications) */
export const typeIcons: Record<NotificationType, string> = {
  feedback_ready: "trophy",
  weekly_report: "chart",
  practice_recommendation: "target",
  question_update: "book",
  service_notice: "megaphone",
  account_security: "shield",
};

/** 사용자가 끌 수 있는 유형. 계정 보안은 끌 수 없다 */
export const preferenceTypes = ["feedback_ready", "weekly_report", "practice_recommendation", "question_update", "service_notice"] as const;
export type PreferenceType = (typeof preferenceTypes)[number];
export type NotificationPreferences = Record<PreferenceType, boolean>;
export const defaultPreferences: NotificationPreferences = {
  feedback_ready: true,
  weekly_report: true,
  practice_recommendation: true,
  question_update: true,
  service_notice: true,
};

/** 연결 대상. 경로는 서버의 target-resolver가 allowlist로만 만든다 (외부 URL 없음) */
export type NotificationTarget =
  | { kind: "report"; sessionId: string; answerId?: string }
  | { kind: "practice"; focus: string; answerId: string; sessionId?: string }
  | { kind: "progress"; periodStart: string }
  | { kind: "setup" }
  | { kind: "notice"; noticeId: string }
  | { kind: "settings" }
  | { kind: "none" };

export type NotificationRecord = {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  target: NotificationTarget;
  eventKey: string;
  createdAt: string;
  readAt: string | null;
  isDemo: boolean;
};

/** 클라이언트로 보내는 형태 (userId·eventKey 제외) */
export type NotificationView = Pick<NotificationRecord, "id" | "type" | "title" | "message" | "createdAt" | "readAt" | "isDemo">;

export const toView = (n: NotificationRecord): NotificationView => ({
  id: n.id,
  type: n.type,
  title: n.title,
  message: n.message,
  createdAt: n.createdAt,
  readAt: n.readAt,
  isDemo: n.isDemo,
});

export const isNotificationType = (v: unknown): v is NotificationType => typeof v === "string" && (notificationTypes as readonly string[]).includes(v);
export const isCategory = (v: unknown): v is NotificationCategory => typeof v === "string" && (notificationCategories as readonly string[]).includes(v);

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 저장된 target JSON을 검증해 알려진 형태만 통과시킨다 (모르는 값은 none) */
export function parseTarget(raw: unknown): NotificationTarget {
  if (!raw || typeof raw !== "object") return { kind: "none" };
  const t = raw as Record<string, unknown>;
  switch (t.kind) {
    case "report":
      return typeof t.sessionId === "string" && UUID_RE.test(t.sessionId)
        ? { kind: "report", sessionId: t.sessionId, ...(typeof t.answerId === "string" && UUID_RE.test(t.answerId) ? { answerId: t.answerId } : {}) }
        : { kind: "none" };
    case "practice":
      return typeof t.answerId === "string" && UUID_RE.test(t.answerId) && typeof t.focus === "string"
        ? { kind: "practice", focus: t.focus.slice(0, 40), answerId: t.answerId, ...(typeof t.sessionId === "string" && UUID_RE.test(t.sessionId) ? { sessionId: t.sessionId } : {}) }
        : { kind: "none" };
    case "progress":
      return typeof t.periodStart === "string" && DATE_RE.test(t.periodStart) ? { kind: "progress", periodStart: t.periodStart } : { kind: "none" };
    case "notice":
      return typeof t.noticeId === "string" && UUID_RE.test(t.noticeId) ? { kind: "notice", noticeId: t.noticeId } : { kind: "none" };
    case "setup":
    case "settings":
      return { kind: t.kind };
    default:
      return { kind: "none" };
  }
}
