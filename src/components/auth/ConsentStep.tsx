"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { signupConsentRows, type LegalDoc } from "@/content/legal";
import { ConsentDialog } from "./ConsentDialog";
import s from "./auth.module.css";

export type ConsentState = { terms: boolean; privacy_collection: boolean; marketing: boolean };

const tagText = { required: "[필수]", optional: "[선택]", notice: "[안내]" } as const;

/**
 * 2단계: 약관 동의. 필수 2개 + 선택(마케팅) 1개. 위탁은 체크 없이 열람용 안내.
 * 전체 동의는 선택 항목을 포함하며 기본은 꺼져 있다.
 */
export function ConsentStep({
  value,
  onChange,
  onBack,
  onSubmit,
  busy,
  error,
}: {
  value: ConsentState;
  onChange: (v: ConsentState) => void;
  onBack: () => void;
  onSubmit: () => void;
  busy: boolean;
  error: string | null;
}) {
  const [open, setOpen] = useState<{ doc: LegalDoc; key: keyof ConsentState | null } | null>(null);
  const [touched, setTouched] = useState(false);
  const all = value.terms && value.privacy_collection && value.marketing;
  const requiredOk = value.terms && value.privacy_collection;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (requiredOk && !busy) onSubmit();
  };

  return (
    <form onSubmit={submit} noValidate>
      <h2 className={s.sectionTitle}>약관 동의</h2>
      <fieldset className={s.consentBox} style={{ padding: 0, margin: "0 0 22px" }}>
        <legend className={s.srOnly}>약관 동의 항목</legend>
        <label className={`${s.check} ${s.consentAll}`}>
          <input type="checkbox" checked={all} onChange={(e) => onChange({ terms: e.target.checked, privacy_collection: e.target.checked, marketing: e.target.checked })} />
          <span>
            아래 약관에 모두 동의합니다. <small>(선택 항목 포함)</small>
          </span>
        </label>
        {signupConsentRows.map((row) => {
          const tagCls = row.kind === "required" ? s.tag : row.kind === "optional" ? s.tagOptional : s.tagNotice;
          const key = row.kind === "notice" ? null : (row.key as keyof ConsentState);
          return (
            <div key={row.key} className={s.consentRow}>
              {key ? (
                <label className={s.check}>
                  <input type="checkbox" checked={value[key]} onChange={(e) => onChange({ ...value, [key]: e.target.checked })} aria-describedby={row.kind === "required" && touched && !value[key] ? "consent-error" : undefined} />
                  <span>
                    <span className={tagCls}>{tagText[row.kind]}</span> {row.label}
                    {row.key === "marketing" ? <span className={s.consentNote}> (이벤트, 신규 기능 안내 등)</span> : null}
                  </span>
                </label>
              ) : (
                <span className={s.noticeLabel}>
                  <span className={s.noticeSpacer} aria-hidden="true" />
                  <span>
                    <span className={tagCls}>{tagText[row.kind]}</span> {row.label} <span className={s.consentNote}>(동의 항목 아님)</span>
                  </span>
                </span>
              )}
              <button type="button" className={s.chevronBtn} onClick={() => setOpen({ doc: row.doc, key })} aria-label={`${row.label} 자세히 보기`}>
                <Icon name="chevron-right" size={20} />
              </button>
            </div>
          );
        })}
      </fieldset>
      {(touched && !requiredOk) || error ? (
        <p id="consent-error" className={s.alert} role="alert" style={{ marginBottom: 16 }}>
          <Icon name="alert-circle" size={18} />
          {error ?? "필수 약관에 동의해 주세요."}
        </p>
      ) : null}
      <div className={s.btnRow}>
        <button type="button" className={s.ghostBtn} onClick={onBack} disabled={busy}>
          이전
        </button>
        <button type="submit" className={s.primary} disabled={busy}>
          {busy ? "가입 중…" : "가입하기"}
        </button>
      </div>
      <ConsentDialog
        doc={open?.doc ?? null}
        onClose={() => setOpen(null)}
        onAgree={open?.key ? () => onChange({ ...value, [open.key as keyof ConsentState]: true }) : undefined}
      />
    </form>
  );
}
