import { Icon, type IconName } from "@/components/ui/Icon";
import { PreviewFrame } from "@/components/ui/PreviewFrame";
import { Waveform } from "@/components/ui/Waveform";
import { availabilityLabel, featureAvailability, isAvailable } from "@/config/featureAvailability";
import s from "./previews.module.css";

const metrics: { icon: IconName; label: string; value: string; tone?: "good" }[] = [
  { icon: "clock", label: "답변 시간", value: "18초 / 1분" },
  { icon: "chart", label: "말하기 속도", value: "적정", tone: "good" },
  { icon: "chat", label: "습관어(음, 어)", value: "1회" },
];

type VoicePracticePreviewProps = {
  /**
   * full: 랜딩 04 (질문 + 발화 지표 + 꼬리질문)
   * question: 이용 방법 02 (질문 + 답변 방식 + 꼬리질문)
   */
  variant?: "full" | "question";
};

/** 실전 연습 화면 예시. 녹음·음성 분석은 실제로 동작하지 않는 정적 화면이다 */
export function VoicePracticePreview({ variant = "full" }: VoicePracticePreviewProps) {
  const voiceReady = isAvailable("voiceAnalysis");
  const followUpState = featureAvailability.followUpQuestions;
  const followUpTag =
    followUpState !== "available" ? <span className={s.miniTag}>{availabilityLabel[followUpState]}</span> : null;

  if (variant === "question") {
    return (
      <PreviewFrame
        label="맞춤 질문 모의면접 화면"
        title="실전 모의면접"
        icon="mic"
        headerExtra={<span className={s.headerMeta}>항공사별 질문 · 객실승무원</span>}
        bodyClassName={s.voiceCompactBody}
      >
        <div className={s.voiceQuestion}>
          <div className={s.voiceQHead}>
            <span>질문</span>
            <span className={s.voiceQCount}>1 / 5</span>
          </div>
          <p className={s.voiceQText}>고객과의 갈등 상황을 해결한 경험이 있다면, 구체적으로 말씀해 주세요.</p>
          <div className={s.voicePlayer}>
            <Waveform count={26} seed={7} progress={0} height={22} className={s.voiceWave} />
            <span className={s.voiceTime}>
              00:00 <span>/ 01:00</span>
            </span>
            <span className={s.voicePause} aria-hidden="true">
              <Icon name="mic" size={16} strokeWidth={2.2} />
            </span>
          </div>
        </div>
        <div className={s.voiceModes}>
          <span className={s.modeLabel}>답변 방식</span>
          <span className={`${s.modeChip} ${s.modeChipActive}`}>
            <Icon name="mic" size={13} />
            음성
          </span>
          <span className={s.modeChip}>
            <Icon name="pen" size={13} />
            텍스트
          </span>
        </div>
        <div className={s.followUp}>
          <p className={s.blockTitle}>
            꼬리질문
            {followUpTag}
          </p>
          <p className={s.followUpText}>그 상황에서 가장 어려웠던 점은 무엇이었나요?</p>
        </div>
      </PreviewFrame>
    );
  }

  return (
    <PreviewFrame
      label="실전 모의면접 화면"
      title="실전 모의면접"
      icon="mic"
      headerExtra={<span className={s.headerMeta}>항공사별 질문 · 객실승무원</span>}
      bodyClassName={s.voiceBody}
    >
      <div className={s.voiceQuestion}>
        <p className={s.voiceQText}>고객과의 갈등 상황을 해결한 경험이 있다면, 구체적으로 말씀해 주세요.</p>
        <div className={s.voicePlayer}>
          <Waveform count={26} seed={5} progress={0.3} height={22} className={s.voiceWave} />
          <span className={s.voiceTime}>
            00:18 <span>/ 01:00</span>
          </span>
          <span className={s.voicePause} aria-hidden="true">
            <Icon name="pause" size={16} strokeWidth={2.4} />
          </span>
        </div>
      </div>

      <div className={s.voiceSide}>
        <div>
          <p className={s.blockTitle}>
            발화 지표
            {!voiceReady ? <span className={s.miniTag}>예시</span> : null}
          </p>
          <dl className={s.metrics}>
            {metrics.map((m) => (
              <div key={m.label}>
                <dt>
                  <Icon name={m.icon} size={14} className={s.mutedIcon} />
                  {m.label}
                </dt>
                <dd className={m.tone === "good" ? s.textGood : undefined}>{m.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className={s.followUp}>
          <p className={s.blockTitle}>
            꼬리질문
            {followUpTag}
          </p>
          <p className={s.followUpText}>그 상황에서 가장 어려웠던 점은 무엇이었나요?</p>
        </div>
      </div>
    </PreviewFrame>
  );
}
