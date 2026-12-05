import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { resolveQuestion } from "@/content/questions";
import { weaknessMeta, type Weakness } from "@/domain/insights";
import s from "@/components/practice/practice.module.css";

/** 취약점별 추천 반복 연습: 추천 이유 + 같은 질문 재답변 */
export function PracticeRecommendation({ items, demo }: { items: Weakness[]; demo?: boolean }) {
  return (
    <ul className={s.recoList}>
      {items.map((w) => {
        const q = resolveQuestion(w.target.questionId);
        return (
          <li key={w.key} className={s.reco}>
            <span className={s.recoIcon} aria-hidden="true">
              <Icon name={weaknessMeta[w.key].icon} size={22} />
            </span>
            <div className={s.recoBody}>
              <p className={s.recoTitle}>{weaknessMeta[w.key].label}</p>
              <p className={s.recoHint}>{weaknessMeta[w.key].hint}</p>
              <p className={s.recoReason}>
                <b>추천 이유</b> {w.reason}
              </p>
              {q ? <p className={s.recoQ}>다시 답할 질문: “{q.text}”</p> : null}
            </div>
            <ButtonLink href={`/interview/${w.target.sessionId}?retry=${w.target.id}`} size="sm" icon="arrow-right" className={demo ? s.disabledLink : undefined}>
              연습하기
            </ButtonLink>
          </li>
        );
      })}
    </ul>
  );
}
