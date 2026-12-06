import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import { toView } from "@/lib/notifications/types";
import { requireNotificationViewer } from "@/lib/notifications/api";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/notifications/{id}  본인 알림만 (다른 사용자 알림은 404) */
export async function GET(_req: Request, { params }: Ctx) {
  const ctx = await requireNotificationViewer();
  if (ctx instanceof Response) return ctx;
  const n = await ctx.store.get(ctx.v.user.id, (await params).id);
  if (!n) return apiError("NOT_FOUND", "알림을 찾을 수 없어요.", 404);
  return NextResponse.json({ notification: toView(n) }, { headers: { "Cache-Control": "no-store" } });
}
