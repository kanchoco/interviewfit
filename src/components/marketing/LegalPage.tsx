import { LegalBody } from "@/components/auth/LegalBody";
import { Container } from "@/components/ui/Container";
import { LEGAL_VERSION, draftNotice, type LegalDoc } from "@/content/legal";
import s from "./LegalPage.module.css";

/** 약관·개인정보처리방침 공개 페이지. 확정본이 아닌 초안임을 상단에 표시한다 */
export function LegalPage({ title, sections }: { title: string; sections: LegalDoc[] }) {
  return (
    <section className={s.wrap} aria-labelledby="legal-title">
      <Container className={s.inner}>
        <span className={s.badge}>검토용 초안</span>
        <h1 id="legal-title" className={s.title}>
          {title}
        </h1>
        <p className={s.meta}>문서 버전: {LEGAL_VERSION}</p>
        <p className={s.notice}>{draftNotice}</p>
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
