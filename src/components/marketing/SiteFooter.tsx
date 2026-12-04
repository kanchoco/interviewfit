import Link from "next/link";
import { Brand } from "@/components/ui/Brand";
import { Container } from "@/components/ui/Container";
import { footerNav } from "@/config/routes";
import styles from "./SiteFooter.module.css";

export function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <Container className={styles.inner}>
        <Brand size="sm" />
        <nav aria-label="푸터 메뉴" className={styles.nav}>
          <ul className={styles.list}>
            {footerNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={styles.link}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className={styles.copy}>© InterviewFit. All rights reserved.</p>
      </Container>
    </footer>
  );
}
