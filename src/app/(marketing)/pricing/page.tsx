import type { Metadata } from "next";
import { ComingSoon } from "@/components/marketing/ComingSoon";

export const metadata: Metadata = {
  title: "요금제 | 인터뷰핏",
  robots: { index: false },
};

export default function Page() {
  return <ComingSoon title="요금제" description="요금제는 확정 후 이 페이지에서 안내해 드릴 예정입니다." />;
}
