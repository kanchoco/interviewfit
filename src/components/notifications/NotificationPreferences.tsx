"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { preferenceTypes, type NotificationPreferences as Prefs, type PreferenceType } from "@/lib/notifications/types";
import s from "./notifications.module.css";

const rows: Record<PreferenceType, { label: string; desc: string }> = {
  feedback_ready: { label: "면접 피드백 완료", desc: "면접의 모든 답변에 AI 평가가 저장되면 알려 드려요." },
  weekly_report: { label: "주간 학습 리포트", desc: "매주 월요일 오전, 지난주 음성 답변 연습 시간과 답변 수를 알려 드려요." },
  practice_recommendation: { label: "반복 훈련 추천", desc: "평가에서 확인된 취약점이 있으면 다시 답할 질문을 추천해 드려요." },
  question_update: { label: "연습 질문 안내", desc: "운영자가 검토한 새 연습 질문을 공개하면 알려 드려요." },
  service_notice: { label: "서비스 공지", desc: "기능 변경, 점검 등 운영 공지를 알려 드려요." },
};

/** 앱 내 알림 유형별 수신 설정. 저장한 설정은 이후 알림에만 적용되고 이미 받은 알림은 그대로 둔다 */
export function NotificationPreferences({ initial }: { initial: Prefs }) {
  const [prefs, setPrefs] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = preferenceTypes.some((k) => prefs[k] !== saved[k]);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/notifications/preferences", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(prefs) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setMsg({ ok: false, text: "저장하지 못했어요. 다시 시도해 주세요." });
    const j = (await res.json()) as { preferences: Prefs };
    setSaved(j.preferences);
    setPrefs(j.preferences);
    setMsg({ ok: true, text: "알림 설정을 저장했어요. 이후 알림부터 적용돼요." });
  };

  return (
    <div style={{ display: "grid", gap: 14 }}>
      <ul className={s.prefList}>
        {preferenceTypes.map((k) => (
          <li key={k} className={s.prefRow}>
            <span className={s.prefText} id={`pref-${k}`}>
              <b>{rows[k].label}</b>
              <small>{rows[k].desc}</small>
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={prefs[k]}
              aria-labelledby={`pref-${k}`}
              className={s.switch}
              onClick={() => setPrefs((p) => ({ ...p, [k]: !p[k] }))}
            />
          </li>
        ))}
      </ul>
      <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <Button onClick={save} disabled={busy || !dirty}>
          {busy ? "저장 중…" : "설정 저장"}
        </Button>
        <p role="status" className={s.status} style={{ color: msg && !msg.ok ? "var(--danger)" : undefined }}>
          {msg?.text}
        </p>
      </div>
    </div>
  );
}
