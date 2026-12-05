import type { Metadata } from "next";
import { DevLoginPanel } from "@/components/auth/DevLoginPanel";
import { ComingSoon } from "@/components/marketing/ComingSoon";
import { safeNextPath } from "@/config/routes";
import { authMode, getCurrentUser, loginAvailable } from "@/lib/auth";

export const metadata: Metadata = {
  title: "무료로 시작하기 | 인터뷰핏",
  robots: { index: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const mode = authMode();
  const available = loginAvailable();
  const user = available ? await getCurrentUser() : null;
  return (
    <ComingSoon title="무료로 시작하기" description="회원가입 기능은 준비 중입니다. 서비스가 열리면 이 페이지에서 무료로 시작할 수 있습니다.">
      {available && mode !== "disabled" ? <DevLoginPanel next={safeNextPath(next)} signedIn={!!user} mode={mode} /> : null}
    </ComingSoon>
  );
}
