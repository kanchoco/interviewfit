"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/ui/Brand";
import { Icon } from "@/components/ui/Icon";
import { routes } from "@/config/routes";
import { AppNav } from "./AppNav";
import s from "./app.module.css";

/** 앱 상단: 브랜드, 모바일 메뉴 드로어, 알림(준비 중), 계정 메뉴 */
export function AppHeader({ displayName }: { displayName: string | null }) {
  const [drawer, setDrawer] = useState(false);
  const [account, setAccount] = useState(false);
  const menuBtn = useRef<HTMLButtonElement>(null);
  const accountBtn = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setDrawer(false);
    setAccount(false);
  }, [pathname]);

  const closeDrawer = useCallback((focus = true) => {
    setDrawer(false);
    if (focus) menuBtn.current?.focus();
  }, []);

  useEffect(() => {
    if (!drawer && !account) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (drawer) closeDrawer();
      if (account) {
        setAccount(false);
        accountBtn.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (account && !accountRef.current?.contains(t) && !accountBtn.current?.contains(t)) setAccount(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    if (drawer) drawerRef.current?.querySelector<HTMLElement>("a")?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [drawer, account, closeDrawer]);

  const logout = async () => {
    await fetch("/api/dev-session", { method: "DELETE" });
    router.push(routes.home);
    router.refresh();
  };

  return (
    <header className={s.header}>
      <div className={s.headerLeft}>
        <button
          ref={menuBtn}
          type="button"
          className={s.iconBtn + " " + s.menuBtn}
          aria-label={drawer ? "메뉴 닫기" : "메뉴 열기"}
          aria-expanded={drawer}
          aria-controls="app-drawer"
          onClick={() => setDrawer((v) => !v)}
        >
          <Icon name={drawer ? "close" : "menu"} size={22} />
        </button>
        <Link href={routes.dashboard} className={s.brand} aria-label="InterviewFit 홈">
          <BrandMark size={26} className={s.brandMark} />
          <span>InterviewFit</span>
        </Link>
      </div>

      <div className={s.headerRight}>
        <button type="button" className={s.iconBtn} aria-label="알림 (준비 중)" title="알림 기능은 준비 중이에요" aria-disabled="true">
          <Icon name="bell" size={20} />
        </button>
        <div className={s.account}>
          <button
            ref={accountBtn}
            type="button"
            className={s.accountBtn}
            aria-haspopup="menu"
            aria-expanded={account}
            aria-controls="account-menu"
            onClick={() => setAccount((v) => !v)}
          >
            <span className={s.avatar} aria-hidden="true">
              <Icon name="user" size={17} />
            </span>
            <span className={s.accountName}>{displayName ? `${displayName}님` : "내 계정"}</span>
            <Icon name="chevron-down" size={16} />
          </button>
          <div id="account-menu" ref={accountRef} role="menu" className={s.accountMenu} hidden={!account}>
            <Link role="menuitem" href={routes.settings} className={s.accountItem}>
              <Icon name="settings" size={17} /> 설정
            </Link>
            <Link role="menuitem" href={routes.subscription} className={s.accountItem}>
              <Icon name="calendar" size={17} /> 구독 관리
            </Link>
            <button role="menuitem" type="button" className={s.accountItem} onClick={logout}>
              <Icon name="logout" size={17} /> 로그아웃
            </button>
          </div>
        </div>
      </div>

      <div id="app-drawer" ref={drawerRef} className={s.drawer} hidden={!drawer}>
        <AppNav label="앱 메뉴" onNavigate={() => closeDrawer(false)} />
      </div>
      {drawer ? <div className={s.scrim} aria-hidden="true" onClick={() => closeDrawer()} /> : null}
    </header>
  );
}
