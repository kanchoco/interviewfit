import { Icon } from "@/components/ui/Icon";
import { starLabels, type Experience } from "@/domain/experience";
import s from "./experiences.module.css";

/** 선택한 경험 카드 상세 (STAR + 배운 점) */
export function ExperienceCard({ e }: { e: Experience }) {
  return (
    <div className={s.card}>
      <dl className={s.star}>
        {starLabels.map((st) => (
          <div key={st.key}>
            <dt>
              <b>{st.letter}</b>
              <span>{st.label}</span>
            </dt>
            <dd>{e[st.key] || <span className={s.empty}>아직 입력하지 않았어요</span>}</dd>
          </div>
        ))}
      </dl>
      <div className={s.lesson}>
        <p className={s.lessonTitle}>
          <Icon name="sparkles" size={16} /> 배운 점
        </p>
        <p>{e.lesson || <span className={s.empty}>아직 입력하지 않았어요</span>}</p>
      </div>
    </div>
  );
}
