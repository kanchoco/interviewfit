import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/LegalPage";
import { privacyPolicySections } from "@/content/legal";

export const metadata: Metadata = {
  title: "개인정보처리방침 | 인터뷰핏",
  robots: { index: false },
};

export default function Page() {
  return <LegalPage title="개인정보처리방침" sections={privacyPolicySections} />;
}
