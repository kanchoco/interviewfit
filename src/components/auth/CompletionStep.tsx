import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { routes } from "@/config/routes";
import s from "./auth.module.css";

/** 3단계: 계정이 실제로 저장되고 로그인 세션이 발급된 뒤에만 보여준다 */
export function CompletionStep({ username }: { username: string }) {
  return (
    <div className={s.done} role="status">
      <span className={s.doneIcon} aria-hidden="true">
        <Icon name="check" size={44} strokeWidth={2.4} />
      </span>
      <h2 className={s.doneTitle}>회원가입이 완료되었습니다!</h2>
      <p className={s.doneText}>
        {username}님, 지금 바로 인터뷰핏에서 승무원 면접 연습을 시작해보세요.
      </p>
      <Link href={routes.dashboard} className={s.primary}>
        시작하기
      </Link>
    </div>
  );
}
