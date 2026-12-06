import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import s from "@/components/auth/auth.module.css";
import { routes } from "@/config/routes";

export const metadata: Metadata = { title: "비밀번호 재설정 | 인터뷰핏", robots: { index: false } };

/** 재설정 토큰을 발급하는 기능이 없으므로 어떤 토큰도 유효하지 않다 */
export default function Page() {
  return (
    <AuthShell title="비밀번호 재설정" subtitle="기능 준비 중이에요.">
      <p className={s.plain}>비밀번호 재설정 링크를 발급하는 기능이 아직 없어요. 이 주소로는 비밀번호를 바꿀 수 없어요.</p>
      <Link href={routes.login} className={s.outline}>
        로그인으로 돌아가기
      </Link>
    </AuthShell>
  );
}
