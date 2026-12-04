import { interviewPolicy } from "@/config/interview-policy";
import { classifyAnswerDuration, durationClassLabel, formatClock } from "@/domain/metrics";
import s from "./interview.module.css";

/** 활성 녹음 시간 표시. 60초 안내를 지나도 멈추지 않고 초과로 표시 */
export function AnswerTimer({ activeMs, running }: { activeMs: number; running: boolean }) {
  const sec = Math.floor(activeMs / 1000);
  const { recommendedMinSec: min, recommendedMaxSec: max, timerGuideSec: guide, hardCapSec: cap } = interviewPolicy;
  const over = sec > guide;
  const cls = classifyAnswerDuration(activeMs);
  const pct = (v: number) => `${Math.min(100, (v / cap) * 100)}%`;
  return (
    <div className={s.timer}>
      <p className={s.timerText} aria-live="off">
        <span className={over ? s.timerOver : undefined}>{formatClock(sec)}</span>
        <span className={s.timerGuide}> / {formatClock(guide)}</span>
        {sec > 0 ? (
          <span className={`${s.timerState} ${cls === "recommended" ? s.stateGood : s.stateWarn}`}>
            {over ? `권장 시간 초과 +${formatClock(sec - guide)}` : durationClassLabel[cls]}
          </span>
        ) : null}
      </p>
      <div
        className={s.timerBar}
        role="meter"
        aria-label="답변 시간"
        aria-valuemin={0}
        aria-valuemax={cap}
        aria-valuenow={sec}
        aria-valuetext={`${sec}초, 권장 ${min}~${max}초`}
      >
        <span className={s.timerBand} style={{ left: pct(min), width: `calc(${pct(max)} - ${pct(min)})` }} />
        <span className={`${s.timerFill} ${running ? s.timerRunning : ""}`} style={{ width: pct(sec) }} />
      </div>
      <p className={s.timerLegend}>
        권장 {min}~{max}초 · 안전 상한 {cap}초
      </p>
    </div>
  );
}
