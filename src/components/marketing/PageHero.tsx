import Image from "next/image";
import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import styles from "./PageHero.module.css";

type PageHeroProps = {
  id: string;
  eyebrow?: string;
  /** 배열이면 줄마다 끊어서 표시 */
  title: string | readonly string[];
  description: string;
  actions?: ReactNode;
  /** 오른쪽 제품 미리보기. 없으면 배경의 날개가 오른쪽을 채운다 */
  visual?: ReactNode;
  size?: "default" | "compact";
};

/**
 * 하위 퍼블릭 페이지(이용 방법, 요금제)의 공통 히어로.
 * 랜딩 히어로와 같은 hero.webp 배경과 흰색 그라디언트를 쓰고, 헤더 아래로 자연스럽게 이어진다.
 */
export function PageHero({ id, eyebrow, title, description, actions, visual, size = "default" }: PageHeroProps) {
  return (
    <section
      className={`${styles.hero} ${size === "compact" ? styles.compact : ""} ${visual ? styles.withVisual : ""}`}
      aria-labelledby={id}
    >
      <div className={styles.bg} aria-hidden="true">
        <Image src="/assets/backgrounds/hero.webp" alt="" fill priority sizes="100vw" className={styles.bgImage} />
        <div className={styles.bgFade} />
      </div>
      <Container className={styles.inner}>
        <div className={styles.copy}>
          {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
          <h1 id={id} className={styles.title}>
            {Array.isArray(title)
              ? title.map((line) => (
                  <span key={line} className={styles.titleLine}>
                    {line}
                  </span>
                ))
              : title}
          </h1>
          <p className={styles.desc}>{description}</p>
          {actions ? <div className={styles.actions}>{actions}</div> : null}
        </div>
        {visual ? <div className={styles.visual}>{visual}</div> : null}
      </Container>
    </section>
  );
}
