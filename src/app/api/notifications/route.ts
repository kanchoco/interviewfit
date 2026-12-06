import { NextResponse } from "next/server";
import { categoryTypes, isCategory, toView } from "@/lib/notifications/types";
import { decodeCursor, encodeCursor } from "@/lib/notifications/cursor";
import { requireNotificationViewer } from "@/lib/notifications/api";

/** GET /api/notifications?category=all|learning|feedback|service&unread=1&cursor=&limit=20 */
export async function GET(req: Request) {
  const ctx = await requireNotificationViewer();
  if (ctx instanceof Response) return ctx;
  const { v, store } = ctx;
  const sp = new URL(req.url).searchParams;
  const category = sp.get("category");
  const types = isCategory(category) && category !== "all" ? categoryTypes[category] : null;
  const limit = Math.min(Math.max(Number(sp.get("limit")) || 20, 1), 50);
  const rows = await store.list(v.user.id, { types, unreadOnly: sp.get("unread") === "1", cursor: decodeCursor(sp.get("cursor")), limit: limit + 1 });
  const page = rows.slice(0, limit);
  const [unreadCount] = await Promise.all([store.unreadCount(v.user.id)]);
  return NextResponse.json(
    { items: page.map(toView), nextCursor: rows.length > limit ? encodeCursor(page[page.length - 1]) : null, unreadCount },
    { headers: { "Cache-Control": "no-store" } },
  );
}
