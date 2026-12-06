import { NextResponse } from "next/server";
import { getViewer } from "@/lib/viewer";
import { getNotificationStore } from "@/lib/notifications/store";
import { resolveTarget } from "@/lib/notifications/target-resolver";

type Ctx = { params: Promise<{ id: string }> };

/**
 * 알림 클릭: 소유권 확인 → 읽음 처리 → 연결 화면으로 이동.
 * 연결 화면이 없거나(공지·보안) 대상이 삭제되었으면 알림 상세로 이동한다. 경로는 서버 allowlist에서만 만든다.
 */
export async function GET(req: Request, { params }: Ctx) {
  const { id } = await params;
  const v = await getViewer();
  if (!v) return NextResponse.redirect(new URL(`/login?next=${encodeURIComponent(`/notifications/${id}`)}`, req.url));
  const store = getNotificationStore();
  const n = store ? await store.markRead(v.user.id, id) : null;
  if (!store || !n) return NextResponse.redirect(new URL("/notifications", req.url));
  const target = await resolveTarget(n, v.repo, store);
  const dest = target.primary && !target.unavailable ? target.primary.href : `/notifications/${n.id}`;
  return NextResponse.redirect(new URL(dest, req.url), { status: 303 });
}
