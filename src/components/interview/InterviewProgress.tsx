import s from "./interview.module.css";

export function InterviewProgress({ current, total, label }: { current: number; total: number; label: string }) {
  return (
    <div className={s.progress}>
      <span className={s.progressLabel}>{label}</span>
      <span className={s.progressCount}>
        <span className="sr-only">질문 </span>
        {current} / {total}
      </span>
      <span className={s.progressTrack} role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={current} aria-label="면접 진행">
        <span style={{ width: `${(current / total) * 100}%` }} />
      </span>
    </div>
  );
}
