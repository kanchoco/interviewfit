import { EmptyState } from "@/components/app/ui";
import a from "@/components/app/app.module.css";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className={a.card}>
      <EmptyState icon="file" title="찾을 수 없는 기록이에요." description="삭제되었거나 접근 권한이 없는 기록이에요." action={<ButtonLink href="/dashboard">홈으로</ButtonLink>} />
    </div>
  );
}
