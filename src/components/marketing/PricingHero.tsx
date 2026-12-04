import { pricingHero } from "@/content/pricing";
import { PageHero } from "./PageHero";

export function PricingHero() {
  return <PageHero id="pricing-title" title={pricingHero.title} description={pricingHero.description} size="compact" />;
}
