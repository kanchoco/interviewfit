import { Icon } from "@/components/ui/Icon";
import s from "./auth.module.css";

const labels = ["계정 정보", "약관 동의", "가입 완료"] as const;

/** 가입 단계 표시. 지난 단계는 체크, 현재 단계는 강조 */
export function StepIndicator({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className={s.steps} aria-label="회원가입 단계">
      {labels.map((label, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "current" : "todo";
        return (
          <li key={label} className={s.step} data-state={state} aria-current={state === "current" ? "step" : undefined}>
            <span className={s.dot} aria-hidden="true">
              {state === "done" ? <Icon name="check" size={18} strokeWidth={2.4} /> : n}
            </span>
            <span>
              {label}
              {state === "done" ? <span className={s.srOnly}> (완료)</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
