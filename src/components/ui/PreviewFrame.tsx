import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import styles from "./ui.module.css";

type PreviewFrameProps = {
  /** 스크린리더용 설명 */
  label: string;
  title?: string;
  icon?: IconName;
  headerExtra?: ReactNode;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
};

/**
 * 제품 미리보기를 감싸는 카드. 내부 요소는 비인터랙티브(figure)로 둔다.
 */
export function PreviewFrame({
  label,
  title,
  icon,
  headerExtra,
  className,
  bodyClassName,
  children,
}: PreviewFrameProps) {
  return (
    <figure className={`${styles.frame} ${className ?? ""}`} aria-label={label}>
      {title ? (
        <div className={styles.frameHeader}>
          {icon ? <Icon name={icon} size={18} className={styles.frameHeaderIcon} /> : null}
          <span className={styles.frameTitle}>{title}</span>
          {headerExtra}
        </div>
      ) : null}
      <div className={`${styles.frameBody} ${bodyClassName ?? ""}`}>{children}</div>
    </figure>
  );
}
