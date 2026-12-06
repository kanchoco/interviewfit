import type { ReactNode } from "react";
import { Brand } from "@/components/ui/Brand";
import s from "./auth.module.css";

/** 로그인·가입 공통 화면: 항공기 배경 위 중앙 카드 */
export function AuthShell({ title, subtitle, children, titleId = "auth-title" }: { title: string; subtitle?: string; children: ReactNode; titleId?: string }) {
  return (
    <main id="main" className={s.page}>
      <section className={s.card} aria-labelledby={titleId}>
        <div className={s.brandRow}>
          <Brand />
        </div>
        <header className={s.head}>
          <h1 id={titleId} className={s.title}>
            {title}
          </h1>
          {subtitle ? <p className={s.sub}>{subtitle}</p> : null}
        </header>
        {children}
      </section>
    </main>
  );
}
