import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";
import styles from "./ui.module.css";

type PreviewFrameProps = {
  /** 스크린리더용 설명. 프리뷰 전체가 '화면 예시'임을 알린다 */
  label: string;
  title?: string;
  icon?: IconName;
  headerExtra?: ReactNode;
  badge?: string;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
};

/**
 * 제품 화면 예시를 감싸는 카드.
 * 실제 기능처럼 오인되지 않도록 항상 '화면 예시' 배지를 표시하고,
 * 내부 요소는 비인터랙티브(figure)로 둔다.
 */
export function PreviewFrame({
  label,
  title,
  icon,
  headerExtra,
  badge = "화면 예시",
  className,
  bodyClassName,
  children,
}: PreviewFrameProps) {
  return (
    <figure className={`${styles.frame} ${className ?? ""}`} aria-label={`${label} (${badge})`}>
      <span className={styles.frameBadge}>{badge}</span>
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
