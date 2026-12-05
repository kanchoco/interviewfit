import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import styles from "./ui.module.css";

type Variant = "primary" | "secondary" | "inverse" | "ghost" | "danger";
type Size = "md" | "sm";

type ButtonLinkProps = {
  iconFirst?: boolean;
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
export function ButtonLink({ href, children, variant = "primary", size = "md", icon, iconFirst, className }: ButtonLinkProps) {
  const cls = [styles.btn, styles[`btn_${variant}`], size === "sm" ? styles.btnSm : "", className ?? ""].join(" ");
  const ic = icon ? <Icon name={icon} size={size === "sm" ? 16 : 18} strokeWidth={2} className={styles.btnIcon} /> : null;
  const content = (
    <>
      {iconFirst ? ic : null}
      <span>{children}</span>
      {!iconFirst ? ic : null}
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

type ButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "className"> & {
  variant?: Variant;
  size?: Size;
  icon?: IconName;
  /** 아이콘을 텍스트 앞에 */
  iconFirst?: boolean;
  className?: string;
};

/** 실제 동작(이벤트)이 있는 버튼. 이동은 ButtonLink를 쓴다 */
export function Button({ variant = "primary", size = "md", icon, iconFirst, className, children, type = "button", ...rest }: ButtonProps) {
  const cls = [styles.btn, styles[`btn_${variant}`], size === "sm" ? styles.btnSm : "", className ?? ""].join(" ");
  const ic = icon ? <Icon name={icon} size={size === "sm" ? 16 : 18} strokeWidth={2} className={styles.btnIcon} /> : null;
  return (
    <button type={type} className={cls} {...rest}>
      {iconFirst ? ic : null}
      <span>{children}</span>
      {!iconFirst ? ic : null}
    </button>
  );
}
