import type { ReactNode } from "react";
import { NotificationsProvider } from "@/components/notifications/NotificationsProvider";
import { AppHeader } from "./AppHeader";
import { AppNav } from "./AppNav";
import s from "./app.module.css";

/** 로그인 이후 공통 레이아웃: 상단 헤더 + 왼쪽 사이드바 + 본문 */
export function AppShell({
  children,
  displayName,
}: {
  children: ReactNode;
  displayName: string | null;
}) {
  return (
    <NotificationsProvider>
      <div className={s.shell}>
        <AppHeader displayName={displayName} />
        <div className={s.body}>
          <aside className={s.sidebar}>
            <AppNav label="주요 메뉴" />
          </aside>
          <main id="main" className={s.main}>
            {children}
          </main>
        </div>
      </div>
    </NotificationsProvider>
  );
}
