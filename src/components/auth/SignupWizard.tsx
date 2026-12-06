"use client";

import { useRef, useState } from "react";
import type { AccountInput } from "@/lib/auth/validation";
import { AccountStep } from "./AccountStep";
import { CompletionStep } from "./CompletionStep";
import { ConsentStep, type ConsentState } from "./ConsentStep";
import { StepIndicator } from "./StepIndicator";

/**
 * 회원가입 3단계. 입력값은 이 컴포넌트의 메모리에만 두고 브라우저 저장소에 남기지 않는다.
 * 가입 실패 시 현재 단계에 머물고, 처리 중에는 중복 요청을 막는다.
 */
export function SignupWizard() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [account, setAccount] = useState<AccountInput>({ email: "", username: "", password: "", passwordConfirm: "" });
  const [consents, setConsents] = useState<ConsentState>({ terms: false, privacy_collection: false, marketing: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const inFlight = useRef(false);

  const submit = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...account, consents }),
      });
      const j = await res.json().catch(() => null);
      if (res.ok) {
        setUsername(j.username);
        // 비밀번호는 더 이상 메모리에 두지 않는다
        setAccount({ email: "", username: "", password: "", passwordConfirm: "" });
        setStep(3);
      } else if (j?.error?.fields) {
        // 입력 문제(중복 등)는 1단계로 돌아가 해당 칸에 표시
        setError(Object.values(j.error.fields as Record<string, string>)[0] ?? j.error.message);
      } else {
        setError(j?.error?.message ?? "가입하지 못했어요. 잠시 후 다시 시도해 주세요.");
      }
    } catch {
      setError("네트워크 연결을 확인해 주세요.");
    }
    setBusy(false);
    inFlight.current = false;
  };

  return (
    <>
      <StepIndicator current={step} />
      {step === 1 ? <AccountStep value={account} onChange={setAccount} onNext={() => setStep(2)} /> : null}
      {step === 2 ? (
        <ConsentStep
          value={consents}
          onChange={setConsents}
          onBack={() => {
            setError(null);
            setStep(1);
          }}
          onSubmit={submit}
          busy={busy}
          error={error}
        />
      ) : null}
      {step === 3 ? <CompletionStep username={username} /> : null}
    </>
  );
}
