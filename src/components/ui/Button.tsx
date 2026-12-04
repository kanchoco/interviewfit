import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import styles from "./ui.module.css";

type Variant = "primary" | "secondary" | "inverse";
type Size = "md" | "sm";

type ButtonLinkProps = {
  href: string;
  children: ReactNode;
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  className?: string;
};

/**
 * 페이지 이동/앵커용 버튼 모양 링크. 실제 동작이 이동이므로 <a>로 렌더링한다.
 * 해시(#) 링크는 Next Link 대신 일반 <a>를 써서 smooth scroll을 CSS에 맡긴다.
 */
export function ButtonLink({ href, children, variant = "primary", size = "md", icon, className }: ButtonLinkProps) {
  const cls = [styles.btn, styles[`btn_${variant}`], size === "sm" ? styles.btnSm : "", className ?? ""].join(" ");
  const content = (
    <>
      <span>{children}</span>
      {icon ? <Icon name={icon} size={size === "sm" ? 16 : 18} strokeWidth={2} className={styles.btnIcon} /> : null}
    </>
  );

  if (href.startsWith("#")) {
    return (
      <a href={href} className={cls}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {content}
    </Link>
  );
}
