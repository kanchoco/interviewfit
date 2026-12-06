"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { typeIcons } from "@/lib/notifications/types";
import { NotificationIcon } from "./NotificationIcon";
import { badgeText, relativeTime, useNotifications } from "./NotificationsProvider";
import s from "./notifications.module.css";

/**
 * 헤더 알림 버튼 + 드롭다운 (최근 5건).
 * 드롭다운을 여는 것만으로는 읽음 처리하지 않는다. 항목을 누르면 읽음 처리 후 연결 화면으로 이동.
 */
export function NotificationBell() {
  const { count, recent, loaded, error, refresh, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    void refresh();
    const focusables = () => [...(panel.current?.querySelectorAll<HTMLElement>("a[href], button:not([disabled])") ?? [])];
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        btn.current?.focus();
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const list = [...(panel.current?.querySelectorAll<HTMLElement>("[data-nav-item]") ?? [])];
        if (!list.length) return;
        e.preventDefault();
        const i = list.indexOf(document.activeElement as HTMLElement);
        const next = e.key === "ArrowDown" ? (i + 1) % list.length : (i - 1 + list.length) % list.length;
        list[next].focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const label = count > 0 ? `알림, 읽지 않은 알림 ${count}개` : "알림, 읽지 않은 알림 없음";

  return (
    <div className={s.bellWrap}>
      <button
        ref={btn}
        type="button"
        className={s.bellBtn}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="notification-popover"
        onClick={() => setOpen((v) => !v)}
      >
        <NotificationIcon name="bell" size={22} />
        {count > 0 ? (
          <span className={s.badge} aria-hidden="true" data-testid="notification-badge">
            {badgeText(count)}
          </span>
        ) : null}
      </button>

      <div id="notification-popover" ref={panel} role="dialog" aria-label="최근 알림" className={s.popover} hidden={!open}>
        <div className={s.popHead}>
          <h2 className={s.popTitle}>알림</h2>
          <button
            type="button"
            className={s.textBtn}
            disabled={busy || count === 0}
            onClick={async () => {
              setBusy(true);
              await markAllRead();
              setBusy(false);
            }}
          >
            <NotificationIcon name="check-all" size={18} /> 모두 읽음
          </button>
        </div>
        {!loaded ? (
          <p className={s.popEmpty}>불러오는 중…</p>
        ) : error && recent.length === 0 ? (
          <p className={s.popEmpty}>
            알림을 불러오지 못했어요.{" "}
            <button type="button" className={s.linkBtn} onClick={() => void refresh()}>
              다시 시도
            </button>
          </p>
        ) : recent.length === 0 ? (
          <p className={s.popEmpty}>아직 알림이 없어요.</p>
        ) : (
          <ul className={s.popList}>
            {recent.map((n) => (
              <li key={n.id}>
                {/* 읽음 처리·이동은 서버 경로에서 (prefetch로 읽음 처리되지 않도록 일반 링크) */}
                <a href={`/notifications/${n.id}/open`} className={s.popItem} data-unread={!n.readAt} data-nav-item>
                  <span className={s.itemIcon}>
                    <NotificationIcon name={typeIcons[n.type]} size={20} />
                  </span>
                  <span className={s.itemBody}>
                    <span className={s.itemTitle}>{n.title}</span>
                    <span className={s.itemMsg}>{n.message}</span>
                  </span>
                  <span className={s.itemMeta}>
                    <time dateTime={n.createdAt}>{relativeTime(n.createdAt)}</time>
                    {!n.readAt ? (
                      <span className={s.dot}>
                        <span className={s.srOnly}>읽지 않음</span>
                      </span>
                    ) : null}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
        <Link href="/notifications" className={s.allLink} data-nav-item>
          모든 알림 보기 <NotificationIcon name="chevron-right" size={18} />
        </Link>
      </div>
    </div>
  );
}
