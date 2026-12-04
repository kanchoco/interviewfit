"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { primaryNav } from "@/config/routes";
import styles from "./SiteHeader.module.css";

/** 현재 경로와 일치하는 메뉴에 aria-current="page"와 블루 강조를 준다 */
export function isCurrent(pathname: string | null, href: string) {
  if (!pathname) return false;
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

export function HeaderNav() {
  const pathname = usePathname();
  return (
    <ul className={styles.navList}>
      {primaryNav.map((item) => {
        const current = isCurrent(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              className={`${styles.navLink} ${current ? styles.navLinkCurrent : ""}`}
              aria-current={current ? "page" : undefined}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
