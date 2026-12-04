import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { isAvailable } from "@/config/featureAvailability";
import { routes } from "@/config/routes";
import { finalCta } from "@/content/landing";
import styles from "./FinalCTA.module.css";

export function FinalCTA() {
  const expertFree = isAvailable("freeExpertFeedback");

  return (
    <section className={styles.cta} aria-labelledby="final-cta-title">
      <div className={styles.bg} aria-hidden="true">
        <Image src="/assets/backgrounds/cta.webp" alt="" fill sizes="100vw" loading="lazy" className={styles.bgImage} />
        <div className={styles.overlay} />
      </div>
      <Container className={styles.inner}>
        <h2 id="final-cta-title" className={styles.title}>
          {finalCta.title}
        </h2>
        <p className={styles.desc}>{expertFree ? finalCta.descriptionWithExpert : finalCta.description}</p>
        {!expertFree ? <p className={styles.note}>{finalCta.expertPendingNote}</p> : null}
        <ButtonLink href={routes.signup} variant="inverse" icon="arrow-right" className={styles.button}>
          {finalCta.button}
        </ButtonLink>
      </Container>
    </section>
  );
}
