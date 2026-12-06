import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import s from "@/components/auth/auth.module.css";
import { routes } from "@/config/routes";

export const metadata: Metadata = { title: "비밀번호 찾기 | 인터뷰핏", robots: { index: false } };

/** 이메일 발송·일회용 토큰이 아직 없어 재설정 기능을 제공하지 않는다 (가짜 전송 성공 화면 없음) */
export default function Page() {
  return (
    <AuthShell title="비밀번호 찾기" subtitle="기능 준비 중이에요.">
      <p className={s.plain}>
        이메일 발송 기능이 아직 연결되지 않아 비밀번호 재설정 메일을 보낼 수 없어요.
        <br />
        기능이 준비되면 이 화면에서 재설정을 요청할 수 있어요.
      </p>
      <Link href={routes.login} className={s.outline}>
        로그인으로 돌아가기
      </Link>
    </AuthShell>
  );
}
