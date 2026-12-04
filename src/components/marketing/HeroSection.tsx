import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { routes } from "@/config/routes";
import { hero } from "@/content/landing";
import { HeroProductPreview } from "./previews/HeroProductPreview";
import styles from "./HeroSection.module.css";

export function HeroSection() {
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.bg} aria-hidden="true">
        <Image
          src="/assets/backgrounds/hero.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className={styles.bgImage}
        />
        <div className={styles.bgFade} />
      </div>

      <Container className={styles.inner}>
        <div className={styles.copy}>
          <p className={styles.eyebrow}>{hero.eyebrow}</p>
          <h1 id="hero-title" className={styles.title}>
            {hero.titleLines.map((line, i) => (
              <span key={i} className={styles.titleLine}>
                {line}
              </span>
            ))}
          </h1>
          <p className={styles.lead}>{hero.lead}</p>
          <p className={styles.desc}>{hero.description}</p>
          <div className={styles.ctas}>
            <ButtonLink href={routes.signup} icon="arrow-right">
              {hero.primaryCta}
            </ButtonLink>
            <ButtonLink href="#features" variant="secondary" icon="chevron-down">
              {hero.secondaryCta}
            </ButtonLink>
          </div>
        </div>

        <div className={styles.visual}>
          <HeroProductPreview />
        </div>
      </Container>
    </section>
  );
}
