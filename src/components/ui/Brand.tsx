import Link from "next/link";
import styles from "./ui.module.css";

/** 제공된 mark.svg / mark-white.svg와 동일한 path. 색만 variant로 바꾼다. */
export function BrandMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 32 26"
      width={size}
      height={(size * 26) / 32}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <path d="M2 12.5 29 3 22 10.5 9 14.6 5 13.4Z" />
      <path d="m9 17 11-3.5-3.5 4.2-7.5 1.1Z" />
      <path d="m15 21 4-1.4-1.3 2.4Z" />
    </svg>
  );
}

type BrandProps = {
  href?: string;
  variant?: "default" | "white";
  size?: "md" | "sm";
};

export function Brand({ href = "/", variant = "default", size = "md" }: BrandProps) {
  return (
    <Link
      href={href}
      className={`${styles.brand} ${variant === "white" ? styles.brandWhite : ""} ${size === "sm" ? styles.brandSm : ""}`}
      aria-label="InterviewFit 홈"
    >
      <BrandMark size={size === "sm" ? 22 : 30} className={styles.brandMark} />
      <span className={styles.brandText}>InterviewFit</span>
    </Link>
  );
}
