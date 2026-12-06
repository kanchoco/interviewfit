import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageBanner } from "@/components/app/ui";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { encodeCursor } from "@/lib/notifications/cursor";
import { getNotificationStore } from "@/lib/notifications/store";
import { categoryTypes, isCategory, toView } from "@/lib/notifications/types";
import { requirePageViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "알림" };

const PAGE = 20;

export default async function NotificationsPage({ searchParams }: { searchParams: Promise<{ category?: string; unread?: string }> }) {
  const v = await requirePageViewer();
  const store = getNotificationStore();
  if (!store) notFound();
  const sp = await searchParams;
  const category = isCategory(sp.category) ? sp.category : "all";
  const unread = sp.unread === "1";
  const rows = await store.list(v.user.id, { types: category === "all" ? null : categoryTypes[category], unreadOnly: unread, cursor: null, limit: PAGE + 1 });
  const page = rows.slice(0, PAGE);
  return (
    <>
      <PageBanner compact title="알림" description="면접 피드백, 학습 리포트, 반복 훈련 추천과 서비스 안내를 모아 봐요." />
      <NotificationCenter
        key={`${category}:${unread}`}
        category={category}
        unread={unread}
        initial={{ items: page.map(toView), nextCursor: rows.length > PAGE ? encodeCursor(page[page.length - 1]) : null }}
      />
    </>
  );
}
