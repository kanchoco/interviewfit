import type { Metadata } from "next";
import { ComingSoon } from "@/components/marketing/ComingSoon";

export const metadata: Metadata = {
  title: "이용 방법 | 인터뷰핏",
  robots: { index: false },
};

export default function Page() {
  return <ComingSoon title="이용 방법" description="인터뷰핏 이용 방법 안내 페이지를 준비하고 있습니다." />;
}
