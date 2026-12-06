import { NextResponse } from "next/server";
import { apiError, readJson } from "@/lib/api";
import { preferenceTypes, type NotificationPreferences } from "@/lib/notifications/types";
import { requireNotificationViewer } from "@/lib/notifications/api";

/** GET/PATCH /api/notifications/preferences  앱 내 알림 유형별 수신 설정 (미래 알림에만 적용) */
export async function GET() {
  const ctx = await requireNotificationViewer();
  if (ctx instanceof Response) return ctx;
  return NextResponse.json({ preferences: await ctx.store.getPreferences(ctx.v.user.id) }, { headers: { "Cache-Control": "no-store" } });
}

export async function PATCH(req: Request) {
  const ctx = await requireNotificationViewer();
  if (ctx instanceof Response) return ctx;
  const body = (await readJson(req, 2_000).catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") return apiError("BAD_REQUEST", "요청 형식이 올바르지 않아요.", 400);
  const current = await ctx.store.getPreferences(ctx.v.user.id);
  const next = { ...current } as NotificationPreferences;
  for (const [k, val] of Object.entries(body)) {
    if (!(preferenceTypes as readonly string[]).includes(k) || typeof val !== "boolean") return apiError("BAD_REQUEST", "알 수 없는 설정이 있어요.", 400);
    next[k as keyof NotificationPreferences] = val;
  }
  const saved = await ctx.store.setPreferences(ctx.v.user.id, next);
  return NextResponse.json({ preferences: next, updatedAt: saved.updatedAt });
}
