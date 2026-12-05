"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import styles from "./DevLoginPanel.module.css";

/**
 * 테스트 계정(과제·시연) 또는 개발용 로컬 계정 시작 패널.
 * 실제 회원가입·로그인은 아직 연동되지 않았다.
 */
export function DevLoginPanel({ next, signedIn, mode }: { next: string; signedIn: boolean; mode: "test-account" | "dev" }) {
  const test = mode === "test-account";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/session", { method: "POST" });
    if (!res.ok) {
      setError("시작하지 못했어요. 잠시 후 다시 시도해 주세요.");
      setBusy(false);
      return;
    }
    router.push(next);
    router.refresh();
  };

  return (
    <div className={styles.panel}>
      <p className={styles.tag}>{test ? "테스트 계정" : "개발 환경 전용"}</p>
      <p className={styles.desc}>
        {test
          ? "회원가입은 준비 중이에요. 지금은 테스트 계정 하나로 모든 기능을 이용할 수 있어요."
          : "실제 회원가입·로그인은 아직 연결되지 않았어요. 개발 환경에서는 이 브라우저에만 저장되는 로컬 계정으로 앱 화면을 확인할 수 있어요."}
      </p>
      {signedIn ? (
        <ButtonLink href={next} icon="arrow-right">
          앱으로 이동
        </ButtonLink>
      ) : (
        <Button onClick={start} disabled={busy} icon="arrow-right">
          {busy ? "준비 중…" : test ? "테스트 계정으로 시작" : "로컬 개발 계정으로 시작"}
        </Button>
      )}
      {error ? (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      ) : null}
    </div>
  );
}
