import { countedHabits, habitKindLabels, type Habit } from "@/domain/evaluation";
import s from "./reports.module.css";

const conf = { high: "확실", medium: "가능성 높음", low: "참고" } as const;

/** 불필요한 언어 습관 후보: 종류, 원문 구절, 교정 제안, 확신도 */
export function LanguageHabitPanel({ habits, sttSource }: { habits: Habit[]; sttSource: boolean }) {
  const counted = countedHabits(habits);
  return (
    <div>
      <p className={s.habitSummary}>
        후보 <b>{counted.length}개</b>
        {habits.length > counted.length ? <span className={s.muted}> (참고용 {habits.length - counted.length}개 별도)</span> : null}
      </p>
      {habits.length === 0 ? (
        <p className={s.muted}>확인된 후보가 없어요.{sttSource ? " 다만 전사 과정에서 습관어가 지워졌을 수 있어요." : ""}</p>
      ) : (
        <ul className={s.habitList}>
          {habits.slice(0, 8).map((h, i) => (
            <li key={`${h.startChar}-${i}`}>
              <span className={s.habitQuote}>“{h.quote}”</span>
              <span className={s.habitKind}>
                {habitKindLabels[h.kind]} · {conf[h.confidence]}
              </span>
              <span className={s.habitTip}>{h.suggestion}</span>
            </li>
          ))}
        </ul>
      )}
      <p className={s.footnote}>맥락상 의미가 있는 ‘그’, ‘저’ 같은 표현은 감점하지 않아요. 횟수는 보조 지표예요.</p>
    </div>
  );
}
