import type { ReactNode } from "react";
import { AppHeader } from "./AppHeader";
import { AppNav } from "./AppNav";
import { DemoBanner } from "./DemoBanner";
import s from "./app.module.css";

/** 로그인 이후 공통 레이아웃: 상단 헤더 + 왼쪽 사이드바 + 본문 */
export function AppShell({ children, displayName, demo }: { children: ReactNode; displayName: string | null; demo: boolean }) {
  return (
    <div className={s.shell}>
      <AppHeader displayName={displayName} />
      <div className={s.body}>
        <aside className={s.sidebar}>
          <AppNav label="주요 메뉴" />
        </aside>
        <main id="main" className={s.main}>
          {demo ? <DemoBanner /> : null}
          {children}
        </main>
      </div>
    </div>
  );
}
