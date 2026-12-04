import { PreviewFrame } from "@/components/ui/PreviewFrame";
import s from "./previews.module.css";

const tabs = ["종합 피드백", "수정 예시", "다음 연습"];

/** 03 피드백 화면 예시. 인용 답변은 창작 샘플 */
export function FeedbackPreview() {
  return (
    <PreviewFrame label="맞춤형 피드백 화면" bodyClassName={s.feedbackFrameBody}>
      <ul className={s.topTabs} aria-label="피드백 보기 방식">
        {tabs.map((t, i) => (
          <li key={t} className={i === 0 ? s.topTabActive : undefined}>
            {t}
          </li>
        ))}
      </ul>

      <div className={s.feedbackBody}>
        <div>
          <p className={s.blockTitle}>주요 피드백</p>
          <ul className={s.issues}>
            <li>
              <span className={`${s.issueDot} ${s.dotDanger}`} aria-hidden="true" />
              <div>
                <p className={`${s.issueTitle} ${s.textDanger}`}>경험의 구체성이 부족해요.</p>
                <p className={s.issueText}>
                  → ‘어떤 상황에서, 어떤 행동을 했는지’가 구체적으로 드러나면 더 설득력 있습니다.
                </p>
              </div>
            </li>
            <li>
              <span className={`${s.issueDot} ${s.dotWarn}`} aria-hidden="true" />
              <div>
                <p className={s.issueTitle}>답변 마무리가 다소 약해요.</p>
                <p className={s.issueText}>→ 핵심 역량과 지원 직무를 연결해 마무리해 보세요.</p>
              </div>
            </li>
          </ul>
        </div>

        <div className={s.quoteBox}>
          <p className={s.blockTitle}>답변 중 확인한 구절</p>
          <blockquote className={s.quote}>
            “팀원들과 협력해서 일을 진행했고, <mark>좋은 결과를 얻었습니다.</mark>”
          </blockquote>
          <p className={s.sampleNote}>창작 샘플 답변</p>
        </div>
      </div>
    </PreviewFrame>
  );
}
