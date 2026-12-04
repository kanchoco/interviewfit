"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import s from "./app.module.css";

/** 데모 모드 표시. 모든 앱 화면 상단에 노출 */
export function DemoBanner() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const off = async () => {
    setBusy(true);
    await fetch("/api/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled: false }) });
    router.refresh();
    setBusy(false);
  };
  return (
    <div className={s.demoBanner} role="status">
      <Icon name="alert" size={18} />
      <p>
        <strong>샘플 데이터</strong> 데모 모드예요. 화면의 기록과 점수는 실제 기록이 아닌 예시이며, 저장되지 않아요.
      </p>
      <button type="button" onClick={off} disabled={busy} className={s.demoOff}>
        데모 끄기
      </button>
    </div>
  );
}
