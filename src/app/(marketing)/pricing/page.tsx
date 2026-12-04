import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { FinalCTA } from "@/components/marketing/FinalCTA";
import { PricingFAQ } from "@/components/marketing/PricingFAQ";
import { PricingHero } from "@/components/marketing/PricingHero";
import { PricingPlans } from "@/components/marketing/PricingPlans";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { faqIntro, faqs, plans, plansIntro, pricingCta, pricingSeo } from "@/content/pricing";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: pricingSeo.title,
  description: pricingSeo.description,
};

export default function PricingPage() {
  return (
    <>
      <PricingHero />
      <section className={styles.plans} aria-labelledby="plans-heading">
        <Container>
          <SectionHeading id="plans-heading" title={plansIntro.heading} rule="bottom" />
          <div className={styles.plansBody}>
            <PricingPlans plans={plans} />
          </div>
        </Container>
      </section>
      <section className={styles.faq} aria-labelledby="faq-heading">
        <Container>
          <SectionHeading id="faq-heading" title={faqIntro.heading} rule="bottom" />
          <div className={styles.faqBody}>
            <PricingFAQ items={faqs} />
          </div>
        </Container>
      </section>
      <FinalCTA title={pricingCta.title} description={pricingCta.description} note={null} />
    </>
  );
}
