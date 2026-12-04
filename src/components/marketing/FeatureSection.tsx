import { Container } from "@/components/ui/Container";
import { features } from "@/content/landing";
import { FeatureShowcase } from "./FeatureShowcase";
import { ManifestoSection } from "./ManifestoSection";

/** Manifesto + 다섯 기능 행. #features 앵커의 도착점 */
export function FeatureSection() {
  const headingId = "features-heading";
  return (
    <section id="features" aria-labelledby={headingId}>
      <Container>
        <ManifestoSection headingId={headingId} />
        <div>
          {features.map((f, i) => (
            <FeatureShowcase key={f.id} feature={f} reverse={i % 2 === 1} />
          ))}
        </div>
      </Container>
    </section>
  );
}
