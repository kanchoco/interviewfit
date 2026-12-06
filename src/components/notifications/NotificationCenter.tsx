"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { categoryLabels, notificationCategories, typeIcons, typeLabels, type NotificationCategory, type NotificationView } from "@/lib/notifications/types";
import { NotificationIcon } from "./NotificationIcon";
import { relativeTime, useNotifications } from "./NotificationsProvider";
import s from "./notifications.module.css";

type Page = { items: NotificationView[]; nextCursor: string | null };

/**
 * 전체 알림함: 카테고리 탭, 읽지 않은 알림만 보기, 20건씩 더 보기, 개별 읽음, 모두 읽음.
 * 필터는 URL(?category=&unread=1)에 남아 새로고침해도 유지된다.
 */
export function NotificationCenter({ category, unread, initial }: { category: NotificationCategory; unread: boolean; initial: Page }) {
  const { markRead, markAllRead, count, refresh } = useNotifications();
  const [items, setItems] = useState(initial.items);
  const [cursor, setCursor] = useState(initial.nextCursor);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setItems(initial.items);
    setCursor(initial.nextCursor);
  }, [initial]);

  const href = (c: NotificationCategory, u: boolean) => {
    const q = new URLSearchParams();
    if (c !== "all") q.set("category", c);
    if (u) q.set("unread", "1");
    const qs = q.toString();
    return `/notifications${qs ? `?${qs}` : ""}`;
  };

  const loadMore = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    setLoadError(false);
    try {
      const q = new URLSearchParams({ category, cursor, limit: "20" });
      if (unread) q.set("unread", "1");
      const res = await fetch(`/api/notifications?${q}`, { cache: "no-store" });
      if (!res.ok) throw new Error();
      const j = (await res.json()) as Page;
      setItems((prev) => [...prev, ...j.items.filter((n) => !prev.some((p) => p.id === n.id))]);
      setCursor(j.nextCursor);
    } catch {
      setLoadError(true);
    }
    setLoadingMore(false);
  };

  const readOne = async (id: string) => {
    const ok = await markRead(id);
    if (ok) {
      setItems((prev) => (unread ? prev.filter((n) => n.id !== id) : prev.map((n) => (n.id === id ? { ...n, readAt: n.readAt ?? new Date().toISOString() } : n))));
      setStatus("읽음으로 표시했어요.");
    } else setStatus("읽음 처리하지 못했어요. 다시 시도해 주세요.");
  };

  const readAll = async () => {
    setBusy(true);
    const n = await markAllRead();
    setBusy(false);
    if (n === null) return setStatus("모두 읽음 처리하지 못했어요. 다시 시도해 주세요.");
    const at = new Date().toISOString();
    setItems((prev) => (unread ? [] : prev.map((x) => ({ ...x, readAt: x.readAt ?? at }))));
    setStatus(n > 0 ? `알림 ${n}개를 읽음으로 표시했어요.` : "읽지 않은 알림이 없어요.");
    void refresh();
  };

  return (
    <div className={s.center}>
      <nav className={s.tabs} aria-label="알림 종류">
        {notificationCategories.map((c) => (
          <Link key={c} href={href(c, unread)} className={s.tab} aria-current={c === category ? "page" : undefined}>
            {categoryLabels[c]}
          </Link>
        ))}
      </nav>
      <div className={s.toolbar}>
        <div className={s.filters}>
          <Link href={href(category, !unread)} className={s.chip} aria-pressed={unread} role="button">
            읽지 않은 알림만 {count > 0 ? `(${count})` : ""}
          </Link>
        </div>
        <div className={s.filters}>
          <button type="button" className={s.textBtn} onClick={readAll} disabled={busy || count === 0}>
            <NotificationIcon name="check-all" size={18} /> 모두 읽음
          </button>
          <Link href="/settings/notifications" className={s.textBtn}>
            <NotificationIcon name="settings" size={18} /> 알림 설정
          </Link>
        </div>
      </div>
      <p className={s.status} role="status">
        {status}
      </p>

      <div className={s.listCard}>
        {items.length === 0 ? (
          <div className={s.footer} style={{ padding: "40px 16px", display: "grid", gap: 6, justifyItems: "center" }}>
            <NotificationIcon name="bell" size={28} />
            <b style={{ color: "var(--navy)" }}>{unread ? "읽지 않은 알림이 없어요." : "아직 알림이 없어요."}</b>
            <span>면접 피드백이 완료되거나 학습 리포트가 준비되면 여기에 알려 드려요.</span>
          </div>
        ) : (
          <ul className={s.list} aria-label={`${categoryLabels[category]} 알림`}>
            {items.map((n) => (
              <li key={n.id} className={s.row} data-unread={!n.readAt}>
                <a href={`/notifications/${n.id}/open`} className={s.rowLink}>
                  <span className={s.itemIcon}>
                    <NotificationIcon name={typeIcons[n.type]} size={20} />
                  </span>
                  <span className={s.itemBody}>
                    <span className={s.tagRow}>
                      <span className={s.typeTag}>{typeLabels[n.type]}</span>
                      {n.isDemo ? <span className={s.sampleTag}>샘플</span> : null}
                      {!n.readAt ? <span className={s.srOnly}>읽지 않음</span> : null}
                    </span>
                    <span className={s.itemTitle}>{n.title}</span>
                    <span className={s.itemMsg}>{n.message}</span>
                  </span>
                  <span className={s.itemMeta}>
                    <time dateTime={n.createdAt}>{relativeTime(n.createdAt)}</time>
                    {!n.readAt ? <span className={s.dot} aria-hidden="true" /> : null}
                  </span>
                </a>
                <span className={s.rowActions}>
                  <Link href={`/notifications/${n.id}`} className={s.small} aria-label={`${n.title} 상세 보기`}>
                    상세
                  </Link>
                  {!n.readAt ? (
                    <button type="button" className={s.small} onClick={() => readOne(n.id)} aria-label={`${n.title} 읽음으로 표시`}>
                      읽음
                    </button>
                  ) : null}
                </span>
              </li>
            ))}
          </ul>
        )}
        {items.length > 0 ? (
          <div className={s.footer}>
            {loadError ? (
              <span>
                더 불러오지 못했어요.{" "}
                <button type="button" className={s.linkBtn} onClick={loadMore}>
                  다시 시도
                </button>
              </span>
            ) : cursor ? (
              <button type="button" className={s.textBtn} onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? "불러오는 중…" : "더 보기"}
              </button>
            ) : (
              <span>마지막 알림이에요.</span>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
