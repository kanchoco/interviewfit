import { manifesto } from "@/content/landing";
import styles from "./ManifestoSection.module.css";

/** 기능 섹션의 도입부. 접근용 h2는 시각적으로 숨기고, 대형 카피는 문단으로 둔다. */
export function ManifestoSection({ headingId }: { headingId: string }) {
  return (
    <div className={styles.manifesto}>
      <h2 id={headingId} className="sr-only">
        {manifesto.srHeading}
      </h2>
      <p className={styles.copy}>
        {manifesto.lines.map((line) => (
          <span key={line} className={styles.line}>
            {line}
          </span>
        ))}
      </p>
      <span className={styles.rule} aria-hidden="true" />
    </div>
  );
}
