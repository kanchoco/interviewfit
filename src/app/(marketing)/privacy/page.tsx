import type { Metadata } from "next";
import { ComingSoon } from "@/components/marketing/ComingSoon";

export const metadata: Metadata = {
  title: "개인정보처리방침 | 인터뷰핏",
  robots: { index: false },
};

export default function Page() {
  return <ComingSoon title="개인정보처리방침" description="개인정보처리방침은 서비스 정식 출시 전에 게시될 예정입니다. 현재 페이지는 확정된 방침이 아닙니다." />;
}
