import "server-only";
import { apiError, isResponse, requireViewer } from "@/lib/api";
import type { Viewer } from "@/lib/viewer";
import { getNotificationStore, type NotificationStore } from "./store";

/** 알림 API 공통: 로그인 사용자 + 저장소. 사용자 ID는 항상 서버 세션에서만 가져온다 */
export async function requireNotificationViewer(): Promise<{ v: Viewer; store: NotificationStore } | Response> {
  const v = await requireViewer();
  if (isResponse(v)) return v;
  const store = getNotificationStore();
  if (!store) return apiError("UNAVAILABLE", "알림을 불러올 수 없어요.", 503);
  return { v, store };
}
