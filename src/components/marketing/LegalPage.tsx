import { LegalBody } from "@/components/auth/LegalBody";
import { Container } from "@/components/ui/Container";
import { LEGAL_VERSION, type LegalDoc } from "@/content/legal";
import s from "./LegalPage.module.css";

/** 약관·개인정보처리방침 공개 페이지 */
export function LegalPage({ title, sections }: { title: string; sections: LegalDoc[] }) {
  return (
    <section className={s.wrap} aria-labelledby="legal-title">
      <Container className={s.inner}>
        <h1 id="legal-title" className={s.title}>
          {title}
        </h1>
        <p className={s.meta} style={{ marginBottom: 28 }}>
          시행일: {LEGAL_VERSION}
        </p>
        {sections.map((doc) => (
          <section key={doc.id} className={s.section} aria-labelledby={`legal-${doc.id}`}>
            <h2 id={`legal-${doc.id}`}>{doc.title}</h2>
            <LegalBody blocks={doc.blocks} />
          </section>
        ))}
      </Container>
    </section>
  );
}
