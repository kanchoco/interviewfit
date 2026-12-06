import { readFileSync } from "fs";
import { expect, test } from "@playwright/test";
import { buildDemoRecords, type DemoFixture } from "@/lib/demo/fixture";
import { buildDemoNotifications, type NotificationsFixture } from "@/lib/demo/notifications-fixture";
import { categoryTypes, parseTarget } from "@/lib/notifications/types";
import { badgeText, relativeTime } from "@/components/notifications/NotificationsProvider";
import { decodeCursor, encodeCursor } from "@/lib/notifications/cursor";
import { kstWeekStart } from "@/domain/metrics";

const fixture = JSON.parse(readFileSync("seed/demo-fixture.json", "utf8")) as DemoFixture;
const nfx = JSON.parse(readFileSync("seed/notifications.demo.json", "utf8")) as NotificationsFixture;
const USER = "5b0e7c62-8f4e-4d55-9f43-2f1c3a7e9d10";

test.describe("발표용 샘플 알림", () => {
  test("7건 중 4건 읽지 않음, 세션·답변 ID가 실제 샘플 기록을 가리킴", () => {
    const now = new Date("2026-12-06T23:00:00+09:00");
    const r = buildDemoRecords(fixture, USER, now);
    const d = buildDemoNotifications(nfx, USER, r, now);
    expect(d.notifications).toHaveLength(7);
    expect(d.notifications.filter((n) => !n.readAt)).toHaveLength(4);
    const sessionIds = new Set(r.sessions.map((s) => s.id));
    const answerIds = new Set(r.answers.map((a) => a.id));
    for (const n of d.notifications) {
      expect(n.userId).toBe(USER);
      if (n.target.kind === "report") expect(sessionIds.has(n.target.sessionId)).toBe(true);
      if (n.target.kind === "practice") expect(answerIds.has(n.target.answerId)).toBe(true);
      if (n.target.kind === "notice") expect(d.notices.map((x) => x.id)).toContain(n.target.noticeId);
    }
    // 피드백 알림은 해당 면접의 평가 완료 시각과 같음
    const fb = d.notifications.find((n) => n.eventKey === "demo:feedback-2")!;
    const session = r.sessions.find((s) => fb.target.kind === "report" && s.id === fb.target.sessionId)!;
    expect(fb.createdAt).toBe(session.completedAt);
  });

  test("같은 날 오전·2주 뒤 실행: 미래 시각 없음, 주간 리포트는 월요일 09:00 KST와 직전 주", () => {
    for (const at of ["2026-12-06T10:00:00+09:00", "2026-12-20T23:00:00+09:00", "2026-12-23T08:00:00+09:00"]) {
      const now = new Date(at);
      const d = buildDemoNotifications(nfx, USER, buildDemoRecords(fixture, USER, now), now);
      for (const n of d.notifications) {
        expect(Date.parse(n.createdAt)).toBeLessThan(now.getTime());
        if (n.readAt) expect(Date.parse(n.readAt)).toBeLessThan(now.getTime());
      }
      const weekly = d.notifications.find((n) => n.type === "weekly_report")!;
      const created = new Date(weekly.createdAt);
      expect(kstWeekStart(created).getTime() + 9 * 3600_000).toBe(created.getTime());
      if (weekly.target.kind !== "progress") throw new Error();
      expect(Date.parse(`${weekly.target.periodStart}T00:00:00+09:00`)).toBe(kstWeekStart(created).getTime() - 7 * 86_400_000);
    }
  });

  test("결정적 ID (재실행해도 같은 알림)", () => {
    const now = new Date("2026-12-06T23:00:00+09:00");
    const a = buildDemoNotifications(nfx, USER, buildDemoRecords(fixture, USER, now), now);
    const b = buildDemoNotifications(nfx, USER, buildDemoRecords(fixture, USER, now), now);
    expect(a.notifications.map((n) => n.id)).toEqual(b.notifications.map((n) => n.id));
    expect(new Set(a.notifications.map((n) => n.eventKey)).size).toBe(7);
  });
});

test.describe("알림 대상·표시 규칙", () => {
  test("대상은 알려진 형태만 통과 (외부 URL·javascript: 차단)", () => {
    expect(parseTarget({ kind: "url", href: "https://evil.example" })).toEqual({ kind: "none" });
    expect(parseTarget({ kind: "report", sessionId: "javascript:alert(1)" })).toEqual({ kind: "none" });
    expect(parseTarget({ kind: "progress", periodStart: "../../etc" })).toEqual({ kind: "none" });
    expect(parseTarget({ kind: "report", sessionId: "5b0e7c62-8f4e-4d55-9f43-2f1c3a7e9d10", extra: "x" })).toEqual({ kind: "report", sessionId: "5b0e7c62-8f4e-4d55-9f43-2f1c3a7e9d10" });
    expect(parseTarget(null)).toEqual({ kind: "none" });
  });

  test("카테고리 매핑과 배지 표기", () => {
    expect(categoryTypes.learning).toEqual(["weekly_report", "practice_recommendation", "question_update"]);
    expect(categoryTypes.feedback).toEqual(["feedback_ready"]);
    expect(categoryTypes.service).toEqual(["service_notice", "account_security"]);
    expect(badgeText(4)).toBe("4");
    expect(badgeText(99)).toBe("99");
    expect(badgeText(100)).toBe("99+");
  });

  test("상대 시간과 커서", () => {
    const now = Date.parse("2026-12-06T14:00:00Z");
    expect(relativeTime("2026-12-06T13:55:00Z", now)).toBe("5분 전");
    expect(relativeTime("2026-12-06T12:00:00Z", now)).toBe("2시간 전");
    expect(relativeTime("2026-12-05T13:00:00Z", now)).toBe("어제");
    expect(relativeTime("2026-12-03T13:00:00Z", now)).toBe("3일 전");
    const c = encodeCursor({ createdAt: "2026-12-06T08:07:10.000Z", id: "5b0e7c62-8f4e-4d55-9f43-2f1c3a7e9d10" });
    expect(decodeCursor(c)).toEqual({ createdAt: "2026-12-06T08:07:10.000Z", id: "5b0e7c62-8f4e-4d55-9f43-2f1c3a7e9d10" });
    expect(decodeCursor("garbage")).toBeNull();
  });
});
