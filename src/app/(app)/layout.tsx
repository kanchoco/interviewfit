import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/AppShell";
import { getViewer } from "@/lib/viewer";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "인터뷰핏", template: "%s | 인터뷰핏" },
  robots: { index: false, follow: false },
};

/** 로그인 이후 영역. 인증되지 않으면 로그인 화면으로 보낸다 (운영 환경에서는 인증 공급자 연동 전까지 항상 차단) */
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/dashboard");
  const profile = await viewer.repo.getProfile(viewer.dataUserId);
  return (
    <AppShell displayName={profile?.displayName ?? null} demo={viewer.demo}>
      {children}
    </AppShell>
  );
}
