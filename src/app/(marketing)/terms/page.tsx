import type { Metadata } from "next";
import { LegalPage } from "@/components/marketing/LegalPage";
import { termsDoc } from "@/content/legal";

export const metadata: Metadata = {
  title: "이용약관 | 인터뷰핏",
  robots: { index: false },
};

export default function Page() {
  return <LegalPage title="이용약관" sections={[termsDoc]} />;
}
