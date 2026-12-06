import { NextResponse } from "next/server";
import { requireNotificationViewer } from "@/lib/notifications/api";

/** POST /api/notifications/read-all  요청 시점까지 생성된 본인의 읽지 않은 알림만 읽음 처리 */
export async function POST() {
  const ctx = await requireNotificationViewer();
  if (ctx instanceof Response) return ctx;
  const { v, store } = ctx;
  const count = await store.markAllRead(v.user.id, new Date().toISOString());
  return NextResponse.json({ count, unreadCount: await store.unreadCount(v.user.id) });
}
