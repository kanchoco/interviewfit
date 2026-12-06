import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { SignupWizard } from "@/components/auth/SignupWizard";
import { routes } from "@/config/routes";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "회원가입 | 인터뷰핏",
  robots: { index: false },
};

export default async function Page() {
  if (await getCurrentUser()) redirect(routes.dashboard);
  return (
    <AuthShell title="회원가입" subtitle="지금 가입하고 나만의 면접 코치를 만나보세요.">
      <SignupWizard />
    </AuthShell>
  );
}
