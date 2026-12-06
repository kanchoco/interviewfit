import "server-only";
import type { Repository } from "@/lib/db";
import type { NotificationStore } from "./store";
import type { NotificationRecord } from "./types";

export type ResolvedAction = { href: string; label: string };
export type ResolvedTarget = {
  primary: ResolvedAction | null;
  secondary: ResolvedAction | null;
  /** 대상이 없거나 접근할 수 없을 때 안내 */
  unavailable: string | null;
  /** 공지 본문 (DB) */
  noticeBody: string | null;
};

/**
 * 알림 대상 → 내부 경로. kind별 allowlist로만 경로를 만들고, 대상의 소유권을 확인한다.
 * 외부 URL이나 임의 경로는 만들지 않는다.
 */
export async function resolveTarget(n: NotificationRecord, repo: Repository, store: NotificationStore): Promise<ResolvedTarget> {
  const none: ResolvedTarget = { primary: null, secondary: null, unavailable: null, noticeBody: null };
  const t = n.target;
  switch (t.kind) {
    case "report": {
      const session = await repo.getSession(n.userId, t.sessionId);
      if (!session) return { ...none, unavailable: "연결된 면접 기록이 삭제되었거나 볼 수 없어요." };
      const answer = t.answerId ? await repo.getAnswer(n.userId, t.answerId) : null;
      return {
        ...none,
        primary: { href: `/reports/${session.id}`, label: "피드백 리포트 보기" },
        secondary: answer && answer.sessionId === session.id ? { href: `/interview/${session.id}?retry=${answer.id}`, label: "관련 질문 다시 연습하기" } : null,
      };
    }
    case "practice": {
      const answer = await repo.getAnswer(n.userId, t.answerId);
      if (!answer) return { ...none, secondary: { href: "/practice", label: "반복 훈련 보기" }, unavailable: "추천 대상 답변이 삭제되었어요. 반복 훈련에서 다른 질문을 골라 보세요." };
      return {
        ...none,
        primary: { href: `/interview/${answer.sessionId}?retry=${answer.id}`, label: "추천 질문 다시 답변하기" },
        secondary: { href: "/practice", label: "반복 훈련 보기" },
      };
    }
    case "progress":
      return { ...none, primary: { href: `/progress?week=${t.periodStart}`, label: "주간 리포트 보기" } };
    case "setup":
      return { ...none, primary: { href: "/interview/setup", label: "면접 연습 시작하기" } };
    case "settings":
      return { ...none, primary: { href: "/settings", label: "계정 설정 보기" } };
    case "notice": {
      const notice = await store.getNotice(t.noticeId);
      return notice ? { ...none, noticeBody: notice.body } : { ...none, unavailable: "공지 본문을 찾을 수 없어요." };
    }
    default:
      return none;
  }
}

/** 목록·드롭다운에서 클릭 시 이동할 경로 (상세 화면) */
export const detailHref = (id: string) => `/notifications/${id}`;
