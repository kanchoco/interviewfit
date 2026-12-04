import { Icon } from "@/components/ui/Icon";
import { PreviewFrame } from "@/components/ui/PreviewFrame";
import s from "./previews.module.css";

const experiences = ["아르바이트", "봉사활동", "팀 프로젝트"];

const star = [
  { key: "S", name: "상황", text: "바쁜 시간대에 고객 불만 발생" },
  { key: "T", name: "과제", text: "신속한 서비스와 문제 해결 필요" },
  { key: "A", name: "행동", text: "고객 응대 방식 수정, 팀원과 역할 조정" },
  { key: "R", name: "결과", text: "재방문 고객 증가, 긍정적 피드백 획득" },
];

/** 05 경험 카드 화면 예시. 카페 사례는 샘플 */
export function ExperienceCardPreview() {
  return (
    <PreviewFrame
      label="나만의 경험 카드 화면"
      title="나만의 경험 카드"
      icon="folder"
      bodyClassName={s.expBody}
    >
      <div className={s.expList}>
        <p className={s.expCount}>전체 경험 (3)</p>
        <ul>
          {experiences.map((e, i) => (
            <li key={e} className={i === 0 ? s.expActive : undefined}>
              <Icon name="folder" size={14} />
              {e}
            </li>
          ))}
        </ul>
      </div>

      <div className={s.expCard}>
        <div className={s.expCardHead}>
          <p className={s.blockTitle}>카페 아르바이트 경험</p>
          <span className={s.sampleChip}>샘플 사례</span>
        </div>
        <dl className={s.star}>
          {star.map((it) => (
            <div key={it.key}>
              <dt>
                <span className={s.starKey}>{it.key}</span>
                <span className={s.starName}>{it.name}</span>
              </dt>
              <dd>{it.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </PreviewFrame>
  );
}
