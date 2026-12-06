"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { NotificationView } from "@/lib/notifications/types";

/**
 * 헤더 배지·드롭다운·알림함이 같은 상태를 쓰도록 하는 클라이언트 저장소.
 * 실시간 연결이 없어서 화면이 보일 때 30초마다, 창 포커스·탭 전환 때, 읽음 처리 직후 다시 조회한다.
 * 다른 탭과는 BroadcastChannel로 변경을 알린다.
 */
type State = { count: number; recent: NotificationView[]; loaded: boolean; error: boolean };
type Ctx = State & {
  refresh: () => Promise<void>;
  markRead: (id: string) => Promise<boolean>;
  markAllRead: () => Promise<number | null>;
};

const NotificationsContext = createContext<Ctx | null>(null);
const POLL_MS = 30_000;
const CHANNEL = "interviewfit-notifications";
export const NOTIFICATIONS_REFRESH_EVENT = "if:notifications-refresh";

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ count: 0, recent: [], loaded: false, error: false });
  const channel = useRef<BroadcastChannel | null>(null);
  const inflight = useRef<Promise<void> | null>(null);

  const refresh = useCallback(() => {
    inflight.current ??= (async () => {
      try {
        const res = await fetch("/api/notifications/unread-count", { cache: "no-store" });
        // 로그아웃·세션 만료: 남은 알림 상태를 비운다
        if (res.status === 401) {
          setState({ count: 0, recent: [], loaded: true, error: false });
          return;
        }
        if (!res.ok) throw new Error(String(res.status));
        const j = (await res.json()) as { count: number; recent: NotificationView[] };
        setState({ count: j.count, recent: j.recent, loaded: true, error: false });
      } catch {
        setState((s) => ({ ...s, loaded: true, error: true }));
      } finally {
        inflight.current = null;
      }
    })();
    return inflight.current;
  }, []);

  const announce = useCallback(() => channel.current?.postMessage("changed"), []);

  const markRead = useCallback(
    async (id: string) => {
      // 낙관적 반영 후 실패하면 다시 조회해 복구
      const prev = state;
      setState((s) => {
        const target = s.recent.find((n) => n.id === id);
        const wasUnread = target ? !target.readAt : false;
        return { ...s, count: Math.max(0, s.count - (wasUnread ? 1 : 0)), recent: s.recent.map((n) => (n.id === id && !n.readAt ? { ...n, readAt: new Date().toISOString() } : n)) };
      });
      const res = await fetch(`/api/notifications/${id}/read`, { method: "PATCH" }).catch(() => null);
      if (!res?.ok) {
        setState(prev);
        await refresh();
        return false;
      }
      const j = (await res.json()) as { unreadCount: number };
      setState((s) => ({ ...s, count: j.unreadCount }));
      announce();
      return true;
    },
    [state, refresh, announce],
  );

  const markAllRead = useCallback(async () => {
    const res = await fetch("/api/notifications/read-all", { method: "POST" }).catch(() => null);
    if (!res?.ok) return null;
    const j = (await res.json()) as { count: number };
    await refresh();
    announce();
    return j.count;
  }, [refresh, announce]);

  useEffect(() => {
    void refresh();
    const tick = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const timer = window.setInterval(tick, POLL_MS);
    const onVisible = () => tick();
    const onExternal = () => void refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    window.addEventListener(NOTIFICATIONS_REFRESH_EVENT, onExternal);
    if ("BroadcastChannel" in window) {
      channel.current = new BroadcastChannel(CHANNEL);
      channel.current.onmessage = () => void refresh();
    }
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.removeEventListener(NOTIFICATIONS_REFRESH_EVENT, onExternal);
      channel.current?.close();
      channel.current = null;
    };
  }, [refresh]);

  const value = useMemo(() => ({ ...state, refresh, markRead, markAllRead }), [state, refresh, markRead, markAllRead]);
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
}

export function useNotifications(): Ctx {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("NotificationsProvider 안에서만 쓸 수 있어요.");
  return ctx;
}

/** 다른 화면(면접 완료 등)에서 배지를 즉시 갱신하고 싶을 때 */
export function requestNotificationsRefresh() {
  window.dispatchEvent(new Event(NOTIFICATIONS_REFRESH_EVENT));
}

/** 상대 시간 (방금, n분 전, n시간 전, 어제, n일 전, 그 외 날짜) */
export function relativeTime(iso: string, now: number = Date.now()): string {
  const diff = Math.max(0, now - Date.parse(iso));
  const min = Math.floor(diff / 60000);
  if (min < 1) return "방금";
  if (min < 60) return `${min}분 전`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}시간 전`;
  const d = Math.floor(h / 24);
  if (d === 1) return "어제";
  if (d < 7) return `${d}일 전`;
  return new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" }).format(new Date(iso));
}

export const badgeText = (n: number) => (n > 99 ? "99+" : String(n));
