import { NextResponse } from "next/server";
import { toView } from "@/lib/notifications/types";
import { requireNotificationViewer } from "@/lib/notifications/api";

/** GET /api/notifications/unread-count  헤더 배지·드롭다운 polling용 (최근 5건 포함) */
export async function GET() {
  const ctx = await requireNotificationViewer();
  if (ctx instanceof Response) return ctx;
  const { v, store } = ctx;
  const [count, recent] = await Promise.all([store.unreadCount(v.user.id), store.list(v.user.id, { types: null, unreadOnly: false, cursor: null, limit: 5 })]);
  return NextResponse.json({ count, recent: recent.map(toView) }, { headers: { "Cache-Control": "no-store" } });
}
