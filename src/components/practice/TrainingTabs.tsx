import Link from "next/link";
import s from "./practice.module.css";

/** 반복 훈련 / 성장 리포트 전환 (시안의 상단 탭). 페이지 이동 링크 */
export function TrainingTabs({ current }: { current: "practice" | "progress" }) {
  return (
    <nav aria-label="훈련과 리포트" className={s.tabs}>
      <Link href="/practice" aria-current={current === "practice" ? "page" : undefined} className={current === "practice" ? s.tabOn : s.tab}>
        반복 훈련
      </Link>
      <Link href="/progress" aria-current={current === "progress" ? "page" : undefined} className={current === "progress" ? s.tabOn : s.tab}>
        성장 리포트
      </Link>
    </nav>
  );
}
