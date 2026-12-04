import { ButtonLink } from "@/components/ui/Button";
import { routes } from "@/config/routes";
import { howItWorksHero } from "@/content/how-it-works";
import { PageHero } from "./PageHero";
import { LaptopInterviewPreview } from "./previews/LaptopInterviewPreview";

export function HowItWorksHero() {
  return (
    <PageHero
      id="how-it-works-title"
      eyebrow={howItWorksHero.eyebrow}
      title={howItWorksHero.title}
      description={howItWorksHero.description}
      actions={
        <>
          <ButtonLink href={routes.signup} icon="arrow-right">
            {howItWorksHero.primaryCta}
          </ButtonLink>
          <ButtonLink href={routes.home} variant="secondary" icon="chevron-right">
            {howItWorksHero.secondaryCta}
          </ButtonLink>
        </>
      }
      visual={<LaptopInterviewPreview />}
    />
  );
}
