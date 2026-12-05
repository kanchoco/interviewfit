"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { activeAppHref, appNav, appSecondaryNav, type AppNavItem } from "@/config/routes";
import s from "./app.module.css";

function Item({ item, active, onNavigate }: { item: AppNavItem; active: boolean; onNavigate?: () => void }) {
  return (
    <li>
      <Link
        href={item.href}
        className={`${s.navItem} ${active ? s.navItemActive : ""}`}
        aria-current={active ? "page" : undefined}
        onClick={onNavigate}
      >
        <Icon name={item.icon} size={19} />
        {item.label}
      </Link>
    </li>
  );
}

/** 사이드바/드로어 공용 메뉴 */
export function AppNav({ onNavigate, label }: { onNavigate?: () => void; label: string }) {
  const pathname = usePathname() ?? "";
  const active = activeAppHref(pathname);
  return (
    <nav aria-label={label} className={s.nav}>
      <ul className={s.navList}>
        {appNav.map((item) => (
          <Item key={item.href} item={item} active={active === item.href} onNavigate={onNavigate} />
        ))}
      </ul>
      <ul className={`${s.navList} ${s.navSecondary}`}>
        {appSecondaryNav.map((item) => (
          <Item key={item.href} item={item} active={active === item.href} onNavigate={onNavigate} />
        ))}
      </ul>
    </nav>
  );
}
