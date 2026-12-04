import s from "./interview.module.css";

const steps = ["설정", "면접 진행", "피드백 확인"];

export function Stepper({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className={s.stepper} aria-label="모의면접 단계">
      {steps.map((label, i) => (
        <li key={label} className={i + 1 === current ? s.stepOn : i + 1 < current ? s.stepDone : undefined} aria-current={i + 1 === current ? "step" : undefined}>
          <span className={s.stepNum}>{i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}
