import { Icon } from "@/components/ui/Icon";
import { featureAvailability } from "@/config/featureAvailability";
import type { Feature } from "@/content/landing";
import { previewComponents } from "./previews";
import styles from "./FeatureShowcase.module.css";

/** 기능 한 행: 카피 + 제품 화면 예시. reverse면 데스크톱에서 프리뷰가 왼쪽 */
export function FeatureShowcase({ feature, reverse }: { feature: Feature; reverse: boolean }) {
  const Preview = previewComponents[feature.preview];
  const headingId = `${feature.id}-title`;
  const pendingNotes = feature.notes.filter(
    (n) => featureAvailability[n.availability] !== "available",
  );

  return (
    <article className={`${styles.row} ${reverse ? styles.reverse : ""}`} aria-labelledby={headingId}>
      <div className={styles.copy}>
        <div className={styles.heading}>
          <span className={styles.number} aria-hidden="true">
            {feature.number}
          </span>
          <h3 id={headingId} className={styles.title}>
            <span className="sr-only">{feature.number}. </span>
            {feature.title}
          </h3>
        </div>
        <p className={styles.desc}>{feature.description}</p>
        {pendingNotes.length > 0 ? (
          <ul className={styles.notes}>
            {pendingNotes.map((n) => (
              <li key={n.text}>{n.text}</li>
            ))}
          </ul>
        ) : null}
        <ul className={styles.tags} aria-label="주요 특징">
          {feature.tags.map((t) => (
            <li key={t.label} className={styles.tag}>
              <Icon name={t.icon} size={19} className={styles.tagIcon} />
              {t.label}
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.preview}>
        <Preview />
      </div>
    </article>
  );
}
