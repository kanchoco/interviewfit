"use client";

import { useState } from "react";
import { Icon, type IconName } from "@/components/ui/Icon";
import s from "./auth.module.css";

type FieldProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  icon: IconName;
  type?: "text" | "email";
  autoComplete?: string;
  error?: string | null;
  hint?: React.ReactNode;
  inputMode?: "email" | "text";
  maxLength?: number;
  autoFocus?: boolean;
};

/** 아이콘이 붙은 입력칸. 라벨은 화면에서 숨기고 스크린리더에 제공한다 (시안: placeholder형) */
export function TextField({ id, label, placeholder, value, onChange, icon, type = "text", autoComplete, error, hint, inputMode, maxLength, autoFocus }: FieldProps) {
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.srOnly}>
        {label}
      </label>
      <div className={s.inputWrap} data-invalid={!!error}>
        <Icon name={icon} size={22} className={s.inputIcon} />
        <input
          id={id}
          className={s.input}
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          inputMode={inputMode}
          maxLength={maxLength}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={describedBy}
          autoFocus={autoFocus}
        />
      </div>
      {error ? (
        <p id={`${id}-err`} className={s.fieldError}>
          {error}
        </p>
      ) : null}
      {hint ? (
        <div id={`${id}-hint`} className={s.fieldHint}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}

/** 비밀번호 입력 + 표시/숨김 토글. 붙여넣기·비밀번호 관리자 허용 */
export function PasswordField({
  id,
  label,
  placeholder,
  value,
  onChange,
  autoComplete,
  error,
  hint,
}: Omit<FieldProps, "icon" | "type" | "inputMode" | "maxLength" | "autoFocus">) {
  const [shown, setShown] = useState(false);
  const describedBy = [error ? `${id}-err` : null, hint ? `${id}-hint` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={s.field}>
      <label htmlFor={id} className={s.srOnly}>
        {label}
      </label>
      <div className={s.inputWrap} data-invalid={!!error}>
        <Icon name="lock" size={22} className={s.inputIcon} />
        <input
          id={id}
          className={s.input}
          type={shown ? "text" : "password"}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          maxLength={256}
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={!!error}
          aria-describedby={describedBy}
        />
        <button type="button" className={s.toggle} onClick={() => setShown((v) => !v)} aria-label={shown ? "비밀번호 숨기기" : "비밀번호 표시"} aria-pressed={shown} aria-controls={id}>
          <Icon name={shown ? "eye" : "eye-off"} size={22} />
        </button>
      </div>
      {error ? (
        <p id={`${id}-err`} className={s.fieldError}>
          {error}
        </p>
      ) : null}
      {hint ? (
        <div id={`${id}-hint`} className={s.fieldHint}>
          {hint}
        </div>
      ) : null}
    </div>
  );
}
