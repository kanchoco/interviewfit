import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { requireNotificationViewer } from "@/lib/notifications/api";

type Ctx = { params: Promise<{ id: string }> };

/** PATCH /api/notifications/{id}/read  읽음 처리 (이미 읽었으면 그대로, 멱등) */
export async function PATCH(_req: Request, { params }: Ctx) {
  const ctx = await requireNotificationViewer();
  if (ctx instanceof Response) return ctx;
  const { v, store } = ctx;
  const n = await store.markRead(v.user.id, (await params).id);
  if (!n) return apiError("NOT_FOUND", "알림을 찾을 수 없어요.", 404);
  return NextResponse.json({ id: n.id, readAt: n.readAt, unreadCount: await store.unreadCount(v.user.id) });
}
