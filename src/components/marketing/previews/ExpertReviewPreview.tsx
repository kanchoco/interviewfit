import { Fragment } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import { PreviewFrame } from "@/components/ui/PreviewFrame";
import { availabilityLabel, featureAvailability } from "@/config/featureAvailability";
import s from "./previews.module.css";

/** 02 검증 과정 예시. 모든 답변을 전문가가 개별 검토한다는 표현은 쓰지 않는다 */
export function ExpertReviewPreview() {
  const expertState = featureAvailability.expertReview;
  const steps: { icon: IconName; title: string; sub: string; highlight?: boolean; badge?: string }[] = [
    { icon: "bot", title: "AI 1차 평가", sub: "초안 채점" },
    {
      icon: "user",
      title: "전문가 검토",
      sub: "평가 기준·채점 결과 정기 검토",
      highlight: true,
      badge: expertState === "available" ? undefined : availabilityLabel[expertState],
    },
    { icon: "check", title: "최종 피드백 반영", sub: "기준 업데이트" },
  ];

  return (
    <PreviewFrame label="전문가 검증 과정" title="전문가 검증 과정" icon="shield">
      <ol className={s.flow}>
        {steps.map((st, i) => (
          <Fragment key={st.title}>
            <li className={`${s.flowStep} ${st.highlight ? s.flowStepHi : ""}`}>
              {st.badge ? <span className={s.flowBadge}>{st.badge}</span> : null}
              <span className={s.flowIcon}>
                <Icon name={st.icon} size={24} />
              </span>
              <span className={s.flowTitle}>{st.title}</span>
              <span className={s.flowSub}>({st.sub})</span>
            </li>
            {i < steps.length - 1 ? (
              <li className={s.flowArrow} aria-hidden="true">
                <Icon name="arrow-right" size={18} />
              </li>
            ) : null}
          </Fragment>
        ))}
      </ol>
    </PreviewFrame>
  );
}
