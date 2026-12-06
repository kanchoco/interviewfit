"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { routes } from "@/config/routes";
import { PasswordField, TextField } from "./PasswordField";
import s from "./auth.module.css";

/** 이메일 또는 아이디 + 비밀번호 로그인. 오류는 계정 존재 여부를 드러내지 않는 한 문장으로 안내 */
export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!loginId.trim() || !password) {
      setError("이메일(또는 아이디)과 비밀번호를 입력해 주세요.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loginId, password, remember, next }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) {
        setError(j?.error?.message ?? "로그인하지 못했어요. 잠시 후 다시 시도해 주세요.");
        setPassword("");
        setBusy(false);
        return;
      }
      router.replace(j?.next ?? routes.dashboard);
      router.refresh();
    } catch {
      setError("네트워크 연결을 확인해 주세요.");
      setBusy(false);
    }
  };

  return (
    <form className={s.form} onSubmit={submit} noValidate aria-describedby={error ? "login-error" : undefined}>
      <TextField id="login-id" label="이메일 또는 아이디" placeholder="이메일 또는 아이디" value={loginId} onChange={setLoginId} icon="mail" autoComplete="username" maxLength={254} />
      <PasswordField id="login-password" label="비밀번호" placeholder="비밀번호" value={password} onChange={setPassword} autoComplete="current-password" />
      <div className={s.row}>
        <label className={s.check}>
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          로그인 상태 유지
        </label>
        <Link href={routes.forgotPassword} className={s.textLink}>
          비밀번호 찾기
        </Link>
      </div>
      {error ? (
        <p id="login-error" className={s.alert} role="alert">
          <Icon name="alert-circle" size={18} />
          {error}
        </p>
      ) : null}
      <button type="submit" className={s.primary} disabled={busy}>
        {busy ? "로그인 중…" : "로그인"}
      </button>
      <p className={s.divider}>아직 계정이 없으신가요?</p>
      <Link href={routes.signup} className={s.outline}>
        회원가입
      </Link>
    </form>
  );
}
