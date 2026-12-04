import type { ComponentType } from "react";
import { Icon } from "@/components/ui/Icon";
import { availabilityLabel, featureAvailability } from "@/config/featureAvailability";
import type { ChecklistItem, ProcessPreviewKey, ProcessStep } from "@/content/how-it-works";
import { AnalysisPreview } from "./previews/AnalysisPreview";
import { FeedbackPreview } from "./previews/FeedbackPreview";
import { OnboardingPreview } from "./previews/OnboardingPreview";
import { VoicePracticePreview } from "./previews/VoicePracticePreview";
import styles from "./ProcessDetail.module.css";

const QuestionPreview = () => <VoicePracticePreview variant="question" />;

const previews: Record<ProcessPreviewKey, ComponentType> = {
  onboarding: OnboardingPreview,
  question: QuestionPreview,
  analysis: AnalysisPreview,
  feedback: FeedbackPreview,
};

function Check({ item }: { item: ChecklistItem }) {
  const state = item.availability ? featureAvailability[item.availability] : undefined;
  return (
    <li className={styles.check}>
      <Icon name="check" size={16} strokeWidth={2.2} className={styles.checkIcon} />
      <span>
        {item.label}
        {state === "planned" ? <span className={styles.planned}>{availabilityLabel.planned}</span> : null}
      </span>
    </li>
  );
}

/** 단계별 상세: 번호·설명 / 화면 예시 / 체크 목록 */
export function ProcessDetail({ steps }: { steps: ProcessStep[] }) {
  return (
    <div className={styles.list}>
      {steps.map((st) => {
        const Preview = previews[st.preview];
        const titleId = `${st.id}-title`;
        return (
          <article key={st.id} id={st.id} className={styles.row} aria-labelledby={titleId}>
            <div className={styles.copy}>
              <div className={styles.heading}>
                <span className={styles.number} aria-hidden="true">
                  {st.number}
                </span>
                <h3 id={titleId} className={styles.title}>
                  <span className="sr-only">{st.number}단계. </span>
                  {st.title}
                </h3>
              </div>
              <p className={styles.desc}>{st.description}</p>
            </div>
            <div className={styles.preview}>
              <Preview />
            </div>
            <ul className={styles.checks} aria-label={`${st.title} 주요 내용`}>
              {st.checks.map((c) => (
                <Check key={c.label} item={c} />
              ))}
            </ul>
          </article>
        );
      })}
    </div>
  );
}
