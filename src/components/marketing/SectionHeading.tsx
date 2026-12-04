import styles from "./SectionHeading.module.css";

/** 하위 페이지 공통 섹션 제목: 짧은 블루 라인 + h2 + 설명 */
export function SectionHeading({
  id,
  title,
  description,
  rule = "top",
}: {
  id: string;
  title: string;
  description?: string;
  rule?: "top" | "bottom";
}) {
  return (
    <div className={styles.wrap}>
      {rule === "top" ? <span className={styles.rule} aria-hidden="true" /> : null}
      <h2 id={id} className={styles.title}>
        {title}
      </h2>
      {rule === "bottom" ? <span className={styles.rule} aria-hidden="true" /> : null}
      {description ? <p className={styles.desc}>{description}</p> : null}
    </div>
  );
}
