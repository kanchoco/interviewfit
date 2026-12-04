import { currentRubric } from "@/content/rubrics";
import { comparable, countedHabits, dimensionLabels, totalScore, type DimensionKey } from "@/domain/evaluation";
import { classifyAnswerDuration, durationClassLabel, formatDuration } from "@/domain/metrics";
import type { AttemptView } from "./AnswerTabs";
import s from "./reports.module.css";

/** 같은 질문의 직전 답변과 최근 답변 비교. 점수는 같은 rubric 버전일 때만 비교 */
export function AnswerComparison({ attempts }: { attempts: AttemptView[] }) {
  const cur = attempts[attempts.length - 1];
  const prev = attempts[attempts.length - 2];
  const sameRubric = comparable(prev.evaluation, cur.evaluation);
  const score = (a: AttemptView) => (a.evaluation ? totalScore(a.evaluation.dimensions, currentRubric.weights) : null);
  const dim = (a: AttemptView, k: DimensionKey) => a.evaluation?.dimensions.find((d) => d.key === k)?.score ?? null;
  const habits = (a: AttemptView) => (a.evaluation ? countedHabits(a.evaluation.habits).length : null);
  const fmt = (v: number | null, unit = "점") => (v === null ? "—" : `${v}${unit}`);

  const rows: { label: string; prev: string; cur: string }[] = [
    {
      label: "답변 시간",
      prev: prev.mode === "voice" ? `${formatDuration(prev.activeMs)} (${durationClassLabel[classifyAnswerDuration(prev.activeMs)]})` : "측정 불가",
      cur: cur.mode === "voice" ? `${formatDuration(cur.activeMs)} (${durationClassLabel[classifyAnswerDuration(cur.activeMs)]})` : "측정 불가",
    },
    { label: "언어 습관 후보", prev: fmt(habits(prev), "개"), cur: fmt(habits(cur), "개") },
  ];
  if (sameRubric) {
    rows.push({ label: "종합 점수", prev: fmt(score(prev)), cur: fmt(score(cur)) });
    for (const k of Object.keys(dimensionLabels) as DimensionKey[]) rows.push({ label: dimensionLabels[k], prev: fmt(dim(prev, k)), cur: fmt(dim(cur, k)) });
  }

  return (
    <section className={s.compare} aria-label="이전 답변과 비교">
      <table>
        <caption>
          이전 답변과 비교 ({prev.attempt}차 → {cur.attempt}차)
        </caption>
        <thead>
          <tr>
            <th scope="col">항목</th>
            <th scope="col">{prev.attempt}차</th>
            <th scope="col">{cur.attempt}차</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>{r.prev}</td>
              <td>{r.cur}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!sameRubric ? <p className={s.footnote}>평가 기준 버전이 다르거나 평가 전이어서 점수는 비교하지 않아요.</p> : null}
    </section>
  );
}
