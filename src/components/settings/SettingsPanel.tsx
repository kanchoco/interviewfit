"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import type { ConsentPurpose } from "@/lib/db/types";
import f from "./forms.module.css";
import s from "./settings.module.css";

const purposes: { key: ConsentPurpose; label: string; desc: string; available: boolean }[] = [
  { key: "voice_processing", label: "음성 녹음 보관·처리", desc: "음성 답변을 저장하고 전사·평가에 사용해요. 철회하면 음성 답변을 제출할 수 없어요.", available: true },
  { key: "expert_review", label: "전문가 열람", desc: "면접 전문가가 내 답변을 열람해 코멘트하는 것에 동의해요.", available: false },
  { key: "dataset_reuse", label: "평가 기준 개선용 데이터 활용", desc: "내 답변을 비식별화해 평가 기준 개선에 활용해요.", available: false },
  { key: "sample_publication", label: "샘플 공개", desc: "내 답변을 비식별화해 예시로 공개해요.", available: false },
];

type Props = {
  displayName: string | null;
  consents: Partial<Record<ConsentPurpose, boolean>>;
  demo: boolean;
};

export function SettingsPanel({ displayName, consents, demo }: Props) {
  const router = useRouter();
  const nameId = useId();
  const [name, setName] = useState(displayName ?? "");
  const [nameMsg, setNameMsg] = useState<string | null>(null);
  const [consentState, setConsentState] = useState(consents);
  const [consentMsg, setConsentMsg] = useState<string | null>(null);
  const [deleteText, setDeleteText] = useState("");
  const [deleteMsg, setDeleteMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const saveName = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName: name }) });
    setNameMsg(res.ok ? "저장했어요." : "저장하지 못했어요.");
    if (res.ok) router.refresh();
  };

  const toggleConsent = async (key: ConsentPurpose, granted: boolean) => {
    setConsentMsg(null);
    const res = await fetch("/api/consents", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ purpose: key, granted }) });
    if (res.ok) {
      setConsentState((c) => ({ ...c, [key]: granted }));
      setConsentMsg(granted ? "동의했어요." : "동의를 철회했어요.");
    } else {
      const j = await res.json().catch(() => null);
      setConsentMsg(j?.error?.message ?? "변경하지 못했어요.");
    }
  };

  const setDemo = async (enabled: boolean) => {
    setBusy(true);
    await fetch("/api/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ enabled }) });
    router.refresh();
    setBusy(false);
  };

  const deleteAll = async () => {
    setBusy(true);
    const res = await fetch("/api/account", { method: "DELETE" });
    setBusy(false);
    if (res.ok) {
      setDeleteMsg("모든 연습 데이터를 삭제했어요.");
      setDeleteText("");
      router.refresh();
    } else {
      const j = await res.json().catch(() => null);
      setDeleteMsg(j?.error?.message ?? "삭제하지 못했어요.");
    }
  };

  return (
    <div className={s.sections}>
      <section className={s.section} aria-labelledby="sec-profile">
        <h2 id="sec-profile">프로필</h2>
        <form onSubmit={saveName} className={f.inline}>
          <label htmlFor={nameId} className={s.label}>
            표시 이름 <small>(선택, 홈 인사말에 사용)</small>
          </label>
          <input id={nameId} className={f.input} style={{ maxWidth: 260 }} value={name} maxLength={20} onChange={(e) => setName(e.target.value)} disabled={demo} placeholder="이름 또는 닉네임" />
          <Button type="submit" size="sm" variant="secondary" disabled={demo}>
            저장
          </Button>
          <span role="status" className={f.ok}>
            {nameMsg}
          </span>
        </form>
      </section>

      <section className={s.section} aria-labelledby="sec-consent">
        <h2 id="sec-consent">동의 관리</h2>
        <p className={s.desc}>각 항목은 따로 동의하며 기본값은 미동의예요. 준비 중인 항목은 동의를 받지 않아요.</p>
        <ul className={s.consents}>
          {purposes.map((p) => {
            const on = !!consentState[p.key];
            return (
              <li key={p.key}>
                <span>
                  <b>{p.label}</b>
                  <small>{p.desc}</small>
                </span>
                {p.available ? (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-label={p.label}
                    className={`${s.switch} ${on ? s.switchOn : ""}`}
                    onClick={() => toggleConsent(p.key, !on)}
                    disabled={demo}
                  >
                    <span>{on ? "동의" : "미동의"}</span>
                  </button>
                ) : (
                  <span className={s.planned}>제공 예정 · 미동의</span>
                )}
              </li>
            );
          })}
        </ul>
        <p role="status" className={f.ok}>
          {consentMsg}
        </p>
      </section>

      <section className={s.section} aria-labelledby="sec-data">
        <h2 id="sec-data">데이터 관리</h2>
        <dl className={s.kv}>
          <div>
            <dt>음성·답변 보관 기간</dt>
            <dd>미정 (정책 확정 전). 확정되면 안내해 드려요.</dd>
          </div>
          <div>
            <dt>음성 파일</dt>
            <dd>비공개로 저장되며, 본인만 짧은 시간 동안 유효한 링크로 재생할 수 있어요.</dd>
          </div>
        </dl>
        <div className={s.danger}>
          <p>
            <b>내 연습 데이터 전체 삭제</b>
            <small>프로필, 경험 카드, 면접 기록, 음성 파일, 평가, 동의 기록을 모두 삭제해요. 되돌릴 수 없어요.</small>
          </p>
          <label className={s.label} htmlFor="del-confirm">
            확인을 위해 <b>삭제</b>를 입력해 주세요
          </label>
          <div className={f.inline}>
            <input id="del-confirm" className={f.input} style={{ maxWidth: 160 }} value={deleteText} onChange={(e) => setDeleteText(e.target.value)} disabled={demo} />
            <Button variant="danger" size="sm" icon="trash" iconFirst disabled={demo || busy || deleteText !== "삭제"} onClick={deleteAll}>
              전체 삭제
            </Button>
          </div>
          <p role="status" className={f.ok}>
            {deleteMsg}
          </p>
        </div>
      </section>

      <section className={s.section} aria-labelledby="sec-demo">
        <h2 id="sec-demo">데모 모드</h2>
        <p className={s.desc}>
          샘플 데이터로 화면을 둘러보는 모드예요. 샘플 기록은 실제 계정 데이터와 분리되어 있고 저장되지 않아요. 켜져 있는 동안 모든 화면에 ‘샘플 데이터’가 표시돼요.
        </p>
        <Button variant={demo ? "secondary" : "ghost"} size="sm" onClick={() => setDemo(!demo)} disabled={busy}>
          {demo ? "데모 모드 끄기" : "데모 모드 켜기"}
        </Button>
      </section>
    </div>
  );
}
