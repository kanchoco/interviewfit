import { Icon } from "@/components/ui/Icon";
import s from "./interview.module.css";

export function QuestionPanel({
  tag,
  text,
  guide,
  showGuide,
  followUp,
}: {
  tag: string;
  text: string;
  guide: string[];
  /** 실전 모드에서는 답변 중 가이드를 숨긴다 */
  showGuide: boolean;
  followUp?: boolean;
}) {
  return (
    <section className={s.question} aria-labelledby="question-text">
      <span className={`${s.qTag} ${followUp ? s.qTagFollow : ""}`}>{tag}</span>
      <h2 id="question-text" className={s.qText}>
        {text}
      </h2>
      {showGuide && guide.length ? (
        <div className={s.guide}>
          <p className={s.guideTitle}>
            <Icon name="target" size={16} /> 답변 가이드
          </p>
          <ul>
            {guide.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
      ) : null}
      <span className={s.window} aria-hidden="true" />
    </section>
  );
}
