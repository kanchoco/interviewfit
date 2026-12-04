import Link from "next/link";
import { Brand } from "@/components/ui/Brand";
import { ButtonLink } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { routes } from "@/config/routes";
import { HeaderNav } from "./HeaderNav";
import { MobileMenu } from "./MobileMenu";
import styles from "./SiteHeader.module.css";

export function SiteHeader() {
  return (
    <header className={styles.header}>
      <Container className={styles.inner}>
        <Brand />

        <nav aria-label="주요 메뉴" className={styles.nav}>
          <HeaderNav />
        </nav>

        <div className={styles.actions}>
          <Link href={routes.login} className={`${styles.navLink} ${styles.login}`}>
            로그인
          </Link>
          <ButtonLink href={routes.signup} size="sm" className={styles.ctaDesktop}>
            무료로 시작하기
          </ButtonLink>
          <ButtonLink href={routes.signup} size="sm" className={styles.ctaMobile}>
            시작하기
          </ButtonLink>
          <MobileMenu />
        </div>
      </Container>
    </header>
  );
}
