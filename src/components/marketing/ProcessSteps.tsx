import { Fragment } from "react";
import { Icon } from "@/components/ui/Icon";
import type { ProcessStep } from "@/content/how-it-works";
import styles from "./ProcessSteps.module.css";

/** 4단계 요약 카드. 각 카드는 아래 상세 섹션으로 이동하는 앵커 링크 */
export function ProcessSteps({ steps }: { steps: ProcessStep[] }) {
  return (
    <ol className={styles.list}>
      {steps.map((st, i) => (
        <Fragment key={st.id}>
          <li className={styles.item}>
            <a href={`#${st.id}`} className={styles.card}>
              <Icon name={st.icon} size={30} strokeWidth={1.6} className={styles.icon} />
              <span className={styles.number}>{st.number}</span>
              <span className={styles.title}>
                <span>{st.cardTitle[0]}</span> <span>{st.cardTitle[1]}</span>
              </span>
              <Icon name="chevron-right" size={18} className={styles.rowChevron} />
            </a>
          </li>
          {i < steps.length - 1 ? (
            <li className={styles.arrow} aria-hidden="true">
              <Icon name="chevron-right" size={22} />
            </li>
          ) : null}
        </Fragment>
      ))}
    </ol>
  );
}
