import { useId, type ReactNode } from "react";
import styles from "./AnswerReport.module.css";

/**
 * 답변 분석 리포트 본문(종합 링 + 구조·내용·전달력 막대).
 * 실제 성과로 오인되지 않도록 숫자 대신 정성적 상태(양호/보완)로 표시한다.
 * 카드 외곽(위치, 테두리)은 사용하는 쪽에서 감싼다.
 */
export const reportItems = [
  { label: "답변 구조", state: "양호", tone: "good", value: 0.8 },
  { label: "내용 적합성", state: "양호", tone: "good", value: 0.72 },
  { label: "전달력", state: "보완", tone: "warn", value: 0.56 },
] as const;

type AnswerReportProps = {
  title?: string;
  /** 링 아래/옆이 아닌 리포트 하단 영역 */
  footer?: ReactNode;
  ringSize?: number;
  className?: string;
};

export function AnswerReport({ title = "답변 분석 리포트", footer, ringSize = 72, className }: AnswerReportProps) {
  const gradId = `ring-${useId().replace(/:/g, "")}`;
  const c = 2 * Math.PI * 26;
  return (
    <div className={className}>
      {title ? <p className={styles.title}>{title}</p> : null}
      <div className={styles.main}>
        <div className={styles.ring} aria-hidden="true">
          <svg viewBox="0 0 64 64" width={ringSize} height={ringSize}>
            <circle cx="32" cy="32" r="26" fill="none" stroke="#E8F0FC" strokeWidth="7" />
            <circle
              cx="32"
              cy="32"
              r="26"
              fill="none"
              stroke={`url(#${gradId})`}
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={`${c * 0.7} ${c}`}
              transform="rotate(-90 32 32)"
            />
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#2469EF" />
                <stop offset="1" stopColor="#1245AA" />
              </linearGradient>
            </defs>
          </svg>
          <span className={styles.ringText}>
            <small>종합</small>양호
          </span>
        </div>
        <ul className={styles.bars}>
          {reportItems.map((r) => (
            <li key={r.label}>
              <span className={styles.barLabel}>{r.label}</span>
              <span className={`${styles.barState} ${r.tone === "warn" ? styles.warn : styles.good}`}>{r.state}</span>
              <span className={styles.barTrack} aria-hidden="true">
                <span style={{ width: `${r.value * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      </div>
      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </div>
  );
}
