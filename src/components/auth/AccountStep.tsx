"use client";

import { useState } from "react";
import { passwordChecks, validateAccount, type AccountErrors, type AccountInput } from "@/lib/auth/validation";
import { PasswordField, TextField } from "./PasswordField";
import s from "./auth.module.css";

/** 1단계: 계정 정보. 형식은 즉시 확인하고, 이메일·아이디 중복은 서버에서 확인한 뒤 다음 단계로 */
export function AccountStep({ value, onChange, onNext }: { value: AccountInput; onChange: (v: AccountInput) => void; onNext: () => void }) {
  const [errors, setErrors] = useState<AccountErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const set = (k: keyof AccountInput) => (v: string) => {
    onChange({ ...value, [k]: v });
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const checks = passwordChecks(value.password);

  const next = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setFormError(null);
    const local = validateAccount(value);
    setErrors(local);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      const res = await fetch("/api/auth/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value.email, username: value.username }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) setFormError(j?.error?.message ?? "확인하지 못했어요. 잠시 후 다시 시도해 주세요.");
      else if (!j.ok) setErrors(j.errors ?? {});
      else onNext();
    } catch {
      setFormError("네트워크 연결을 확인해 주세요.");
    }
    setBusy(false);
  };

  return (
    <form className={s.form} onSubmit={next} noValidate>
      <h2 className={s.sectionTitle}>계정 정보 입력</h2>
      <TextField
        id="su-email"
        label="이메일"
        placeholder="이메일 (예: user@example.com)"
        type="email"
        inputMode="email"
        icon="mail"
        value={value.email}
        onChange={set("email")}
        autoComplete="email"
        maxLength={254}
        error={errors.email}
        autoFocus
      />
      <TextField
        id="su-username"
        label="아이디 (영문 소문자·숫자 4~20자)"
        placeholder="아이디 (영문 소문자·숫자 4~20자)"
        icon="user"
        value={value.username}
        onChange={(v) => set("username")(v.toLowerCase())}
        autoComplete="username"
        maxLength={20}
        error={errors.username}
      />
      <PasswordField
        id="su-password"
        label="비밀번호 (영문·숫자·특수문자 포함 8자 이상)"
        placeholder="비밀번호 (영문·숫자·특수문자 포함 8자 이상)"
        value={value.password}
        onChange={set("password")}
        autoComplete="new-password"
        error={errors.password}
        hint={
          value.password ? (
            <ul className={s.checks} aria-label="비밀번호 조건">
              <li data-ok={checks.length}>8~128자</li>
              <li data-ok={checks.letter}>영문</li>
              <li data-ok={checks.digit}>숫자</li>
              <li data-ok={checks.special}>특수문자</li>
            </ul>
          ) : null
        }
      />
      <PasswordField id="su-password2" label="비밀번호 확인" placeholder="비밀번호 확인" value={value.passwordConfirm} onChange={set("passwordConfirm")} autoComplete="new-password" error={errors.passwordConfirm} />
      {formError ? (
        <p className={s.alert} role="alert">
          {formError}
        </p>
      ) : null}
      <button type="submit" className={s.primary} disabled={busy}>
        {busy ? "확인 중…" : "다음"}
      </button>
    </form>
  );
}
