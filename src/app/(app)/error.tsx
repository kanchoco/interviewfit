"use client";

import { ErrorState } from "@/components/app/ui";
import a from "@/components/app/app.module.css";
import { Button } from "@/components/ui/Button";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className={a.card}>
      <ErrorState
        title="화면을 불러오지 못했어요."
        description="잠시 후 다시 시도해 주세요. 문제가 계속되면 새로고침해 주세요."
        action={
          <Button onClick={reset} icon="refresh" iconFirst>
            다시 시도
          </Button>
        }
      />
    </div>
  );
}
