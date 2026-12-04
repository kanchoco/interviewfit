import { Icon, type IconName } from "@/components/ui/Icon";
import { PreviewFrame } from "@/components/ui/PreviewFrame";
import { isAvailable } from "@/config/featureAvailability";
import { AnswerReport } from "./AnswerReport";
import s from "./previews.module.css";

const metrics: { icon: IconName; label: string; value: string; good?: boolean }[] = [
  { icon: "clock", label: "답변 시간", value: "48초 / 1분" },
  { icon: "chart", label: "말하기 속도", value: "적정", good: true },
  { icon: "chat", label: "습관어(음, 어)", value: "2회" },
];

/** 이용 방법 03: 분석 리포트 화면 예시. 값은 모두 가상의 예시 */
export function AnalysisPreview() {
  const voiceReady = isAvailable("voiceAnalysis");
  return (
    <PreviewFrame label="답변 분석 리포트 화면" title="답변 분석 리포트" icon="chart" bodyClassName={s.analysisBody}>
      <AnswerReport title="" ringSize={64} />
      <div className={s.analysisSide}>
        <p className={s.blockTitle}>
          발화 지표
          {!voiceReady ? <span className={s.miniTag}>예시 값</span> : null}
        </p>
        <dl className={s.metrics}>
          {metrics.map((m) => (
            <div key={m.label}>
              <dt>
                <Icon name={m.icon} size={14} className={s.mutedIcon} />
                {m.label}
              </dt>
              <dd className={m.good ? s.textGood : undefined}>{m.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </PreviewFrame>
  );
}
