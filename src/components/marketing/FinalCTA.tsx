import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { isAvailable } from "@/config/featureAvailability";
import { routes } from "@/config/routes";
import { finalCta } from "@/content/landing";
import styles from "./FinalCTA.module.css";

type FinalCTAProps = {
  /** 생략하면 랜딩페이지 기본 문구 */
  title?: string;
  description?: string;
  /** 보조 안내 배지. null이면 표시하지 않음. 생략하면 랜딩 기본 동작(전문가 피드백 상태) */
  note?: string | null;
  buttonLabel?: string;
};

/** 모든 퍼블릭 페이지 하단에서 공유하는 CTA. 배경/버튼/레이아웃은 동일하고 문구만 바뀐다 */
export function FinalCTA({ title, description, note, buttonLabel }: FinalCTAProps) {
  const expertFree = isAvailable("freeExpertFeedback");
  const desc = description ?? (expertFree ? finalCta.descriptionWithExpert : finalCta.description);
  const badge = note === undefined ? (expertFree ? null : finalCta.expertPendingNote) : note;

  return (
    <section className={styles.cta} aria-labelledby="final-cta-title">
      <div className={styles.bg} aria-hidden="true">
        <Image src="/assets/backgrounds/cta.webp" alt="" fill sizes="100vw" loading="lazy" className={styles.bgImage} />
        <div className={styles.overlay} />
      </div>
      <Container className={styles.inner}>
        <h2 id="final-cta-title" className={styles.title}>
          {title ?? finalCta.title}
        </h2>
        <p className={styles.desc}>{desc}</p>
        {badge ? <p className={styles.note}>{badge}</p> : null}
        <ButtonLink href={routes.signup} variant="inverse" icon="arrow-right" className={styles.button}>
          {buttonLabel ?? finalCta.button}
        </ButtonLink>
      </Container>
    </section>
  );
}
