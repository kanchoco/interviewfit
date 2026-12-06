import { Pill } from "@/components/app/ui";
import { Icon } from "@/components/ui/Icon";
import { interviewPolicy } from "@/config/interview-policy";
import { currentRubric, rubricLabel } from "@/content/rubrics";
import { countedHabits, dimensionLabels, totalScore, type DimensionKey } from "@/domain/evaluation";
import { average, classifyAnswerDuration, durationClassLabel, formatDuration } from "@/domain/metrics";
import type { QuestionView } from "./AnswerTabs";
import s from "./reports.module.css";

/** 세션 종합: 질문별 최신 시도 기준. 측정 불가 항목은 그대로 표시 */
export function ReportSummary({ questions }: { questions: QuestionView[] }) {
  const latest = questions.map((q) => q.attempts[q.attempts.length - 1]);
  // 가장 최근 평가의 기준 버전으로만 집계 (기준이 다른 점수는 섞지 않음)
  const version = [...latest].filter((a) => a.evaluation).sort((x, y) => y.submittedAt.localeCompare(x.submittedAt))[0]?.evaluation?.rubricVersion ?? currentRubric.version;
  const evals = latest.map((a) => a.evaluation).filter((e) => e && e.rubricVersion === version);
  const dims = (Object.keys(dimensionLabels) as DimensionKey[]).map((k) => {
    const vals = evals.map((e) => e!.dimensions.find((d) => d.key === k)?.score).filter((v): v is number => typeof v === "number");
    const avg = average(vals);
    return { key: k, value: avg === null ? null : Math.round(avg) };
  });
  const totals = evals.map((e) => totalScore(e!.dimensions, currentRubric.weights)).filter((v): v is number => v !== null);
  const total = average(totals);
  const voice = latest.filter((a) => a.mode === "voice" && a.activeMs);
  const avgDur = average(voice.map((a) => a.activeMs!));
  const habitCount = latest.reduce((n, a) => n + (a.evaluation ? countedHabits(a.evaluation.habits).length : 0), 0);
  const evaluatedCount = latest.filter((a) => a.evaluation).length;

  return (
    <section className={s.summary} aria-labelledby="summary-title">
      <div className={s.summaryMain}>
        <h2 id="summary-title" className={s.summaryTitle}>
          <Icon name="chart" size={19} /> 종합 평가
        </h2>
        <p className={s.summaryScore}>{total === null ? "측정 불가" : `${Math.round(total)}점`}</p>
        <p className={s.footnote}>
          {rubricLabel(version)}({version}) · 질문별 최신 답변 {evaluatedCount}개 기준
          {total === null ? " · AI 평가가 연결되지 않았거나 측정할 수 없는 항목이 있어요." : ""}
        </p>
      </div>
      <ul className={s.summaryDims}>
        {dims.map((d) => (
          <li key={d.key}>
            <span>{dimensionLabels[d.key]}</span>
            <b>{d.value === null ? "측정 불가" : `${d.value}점`}</b>
          </li>
        ))}
        <li>
          <span>평균 답변 시간</span>
          <b>
            {avgDur === null ? "—" : formatDuration(avgDur)}{" "}
            {avgDur !== null ? <Pill tone={classifyAnswerDuration(avgDur) === "recommended" ? "good" : "warn"}>{durationClassLabel[classifyAnswerDuration(avgDur)]}</Pill> : null}
          </b>
        </li>
        <li>
          <span>불필요한 언어 습관</span>
          <b>{evaluatedCount ? `${habitCount}개` : "—"}</b>
        </li>
      </ul>
      <p className={s.footnote}>
        답변 시간은 {interviewPolicy.recommendedMinSec}~{interviewPolicy.recommendedMaxSec}초를 권장해요. 길이만으로 내용 점수나 합격 여부를 판단하지 않아요.
      </p>
    </section>
  );
}
