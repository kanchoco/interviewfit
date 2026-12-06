import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { MarkReadOnView } from "@/components/notifications/MarkReadOnView";
import { NotificationIcon } from "@/components/notifications/NotificationIcon";
import s from "@/components/notifications/notifications.module.css";
import { getNotificationStore } from "@/lib/notifications/store";
import { resolveTarget } from "@/lib/notifications/target-resolver";
import { typeIcons, typeLabels } from "@/lib/notifications/types";
import { requirePageViewer } from "@/lib/viewer";

export const metadata: Metadata = { title: "알림 상세" };

const dateFmt = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false });

/** 알림 상세: 본인 알림만 (다른 사용자 알림은 404). 연결 화면은 서버 allowlist로 해석 */
export default async function NotificationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const v = await requirePageViewer();
  const store = getNotificationStore();
  const { id } = await params;
  const n = store ? await store.get(v.user.id, id) : null;
  if (!store || !n) notFound();
  const target = await resolveTarget(n, v.repo, store);

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <Link href="/notifications" className={s.back}>
        <NotificationIcon name="arrow-left" size={20} /> 알림 목록
      </Link>
      <article className={s.detail} aria-labelledby="notification-title">
        <MarkReadOnView id={n.id} unread={!n.readAt} />
        <span className={s.detailIcon}>
          <NotificationIcon name={typeIcons[n.type]} size={32} />
        </span>
        <span className={s.tagRow}>
          <span className={s.typeTag}>{typeLabels[n.type]}</span>
          {n.isDemo ? <span className={s.sampleTag}>발표용 샘플 알림</span> : null}
        </span>
        <h1 id="notification-title" className={s.detailTitle}>
          {n.title}
        </h1>
        <p className={s.detailDate}>
          <time dateTime={n.createdAt}>{dateFmt.format(new Date(n.createdAt))}</time>
        </p>
        <p className={s.detailBody}>{target.noticeBody ?? n.message}</p>
        {target.unavailable ? <p className={s.note}>{target.unavailable}</p> : null}
        {target.primary || target.secondary ? (
          <div className={s.actions}>
            {target.primary && !target.unavailable ? (
              <ButtonLink href={target.primary.href} icon="arrow-right">
                {target.primary.label}
              </ButtonLink>
            ) : null}
            {target.secondary ? (
              <ButtonLink href={target.secondary.href} variant="secondary">
                {target.secondary.label}
              </ButtonLink>
            ) : null}
          </div>
        ) : null}
      </article>
    </div>
  );
}
