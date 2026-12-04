import { Icon } from "@/components/ui/Icon";
import { PreviewFrame } from "@/components/ui/PreviewFrame";
import { isAvailable } from "@/config/featureAvailability";
import s from "./previews.module.css";

const tabs = ["종합 평가", "답변 구조", "내용 적합성", "전달력"];
const criteria = [
  "결론이 먼저 제시되었는가",
  "근거가 구체적으로 제시되었는가",
  "경험을 통해 배운 점이 드러나는가",
];

/** 01 평가 기준 화면 예시. 데이터 확보 전에는 출처를 만들어내지 않고 '예정'으로 표시 */
export function RubricPreview() {
  const ready = isAvailable("dataRubric");
  return (
    <PreviewFrame label="평가 기준 화면" title="평가 기준" icon="layers" bodyClassName={s.rubricBody}>
      <ul className={s.sideTabs} aria-label="평가 영역">
        {tabs.map((t, i) => (
          <li key={t} className={i === 1 ? s.sideTabActive : undefined}>
            <span className={s.sideTabDot} aria-hidden="true" />
            {t}
          </li>
        ))}
      </ul>

      <div className={s.rubricMain}>
        <p className={s.blockTitle}>답변 구조 평가 기준</p>
        <ul className={s.checklist}>
          {criteria.map((c) => (
            <li key={c}>
              <Icon name="check" size={15} strokeWidth={2.2} className={s.checkIcon} />
              <span>{c}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className={s.sources}>
        <p className={s.blockTitle}>기준 출처</p>
        <ul>
          <li>
            <Icon name="file" size={15} className={s.mutedIcon} />
            <span>합격생 답변 사례</span>
          </li>
          <li>
            <Icon name="file" size={15} className={s.mutedIcon} />
            <span>면접 평가 가이드</span>
          </li>
        </ul>
        {!ready ? <p className={s.pendingTag}>데이터 확보 및 기준 검증 예정</p> : null}
      </div>
    </PreviewFrame>
  );
}
