import { Icon } from "@/components/ui/Icon";
import { PreviewFrame } from "@/components/ui/PreviewFrame";
import s from "./previews.module.css";

const steps = [
  { label: "기본 정보", state: "done" },
  { label: "목표 설정", state: "current" },
  { label: "준비 정보", state: "todo" },
] as const;

/** 이용 방법 01: 초기 설정 화면 예시. 선택 상자는 정적 모양이며 입력되지 않는다 */
export function OnboardingPreview() {
  return (
    <PreviewFrame label="초기 설정 화면" title="초기 설정" icon="user" bodyClassName={s.onbBody}>
      <ol className={s.stepper} aria-label="설정 단계">
        {steps.map((st, i) => (
          <li key={st.label} className={s[`stepper_${st.state}`]} aria-current={st.state === "current" ? "step" : undefined}>
            <span className={s.stepperNum} aria-hidden="true">
              {st.state === "done" ? <Icon name="check" size={11} strokeWidth={2.6} /> : i + 1}
            </span>
            {st.label}
          </li>
        ))}
      </ol>

      <p className={s.onbPrompt}>목표하는 항공사와 직무를 선택해 주세요.</p>
      <div className={s.onbFields}>
        <span className={s.fakeSelect}>
          <Icon name="plane" size={14} className={s.mutedIcon} />
          <span>국내 항공사</span>
          <Icon name="chevron-down" size={14} className={s.fakeSelectCaret} />
        </span>
        <span className={s.fakeSelect}>
          <Icon name="user" size={14} className={s.mutedIcon} />
          <span>객실승무원</span>
          <Icon name="chevron-down" size={14} className={s.fakeSelectCaret} />
        </span>
      </div>

      <div className={s.onbExp}>
        <span className={s.onbExpLabel}>
          <Icon name="folder" size={14} />
          경험 카드 <em>(선택)</em>
        </span>
        <span className={s.onbStar} aria-label="STAR: 상황, 과제, 행동, 결과">
          {["S", "T", "A", "R"].map((k) => (
            <b key={k} aria-hidden="true">
              {k}
            </b>
          ))}
        </span>
      </div>
    </PreviewFrame>
  );
}
