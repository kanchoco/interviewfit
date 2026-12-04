import type { Metadata } from "next";
import { ComingSoon } from "@/components/marketing/ComingSoon";

export const metadata: Metadata = {
  title: "무료로 시작하기 | 인터뷰핏",
  robots: { index: false },
};

export default function Page() {
  return <ComingSoon title="무료로 시작하기" description="회원가입 기능은 준비 중입니다. 서비스가 열리면 이 페이지에서 무료로 시작할 수 있습니다." />;
}
