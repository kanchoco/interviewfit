import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { routes } from "@/config/routes";
import styles from "./ComingSoon.module.css";

type ComingSoonProps = {
  title: string;
  description: string;
  children?: React.ReactNode;
};

/** 아직 구현되지 않은 페이지의 공통 '준비 중' 화면. 실제 기능처럼 보이는 폼은 두지 않는다. */
export function ComingSoon({ title, description, children }: ComingSoonProps) {
  return (
    <section className={styles.wrap} aria-labelledby="coming-soon-title">
      <Container className={styles.inner}>
        <span className={styles.badge}>준비 중</span>
        <h1 id="coming-soon-title" className={styles.title}>
          {title}
        </h1>
        <p className={styles.desc}>{description}</p>
        {children}
        <ButtonLink href={routes.home} variant="secondary">
          홈으로 돌아가기
        </ButtonLink>
      </Container>
    </section>
  );
}
