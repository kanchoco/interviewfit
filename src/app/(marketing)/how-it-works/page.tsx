import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { FinalCTA } from "@/components/marketing/FinalCTA";
import { HowItWorksHero } from "@/components/marketing/HowItWorksHero";
import { ProcessDetail } from "@/components/marketing/ProcessDetail";
import { ProcessSteps } from "@/components/marketing/ProcessSteps";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { howItWorksCta, howItWorksSeo, processIntro, processSteps } from "@/content/how-it-works";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: howItWorksSeo.title,
  description: howItWorksSeo.description,
};

export default function HowItWorksPage() {
  return (
    <>
      <HowItWorksHero />
      <section className={styles.process} aria-labelledby="process-heading">
        <Container>
          <SectionHeading id="process-heading" title={processIntro.heading} description={processIntro.description} />
          <div className={styles.steps}>
            <ProcessSteps steps={processSteps} />
          </div>
          <ProcessDetail steps={processSteps} />
        </Container>
      </section>
      <FinalCTA title={howItWorksCta.title} description={howItWorksCta.description} note={null} />
    </>
  );
}
