"use client";

import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { enabledAirlines } from "@/config/airlines";
import { categoryLabels, questions, type QuestionCategory } from "@/content/questions";
import f from "@/components/settings/forms.module.css";
import s from "./practice.module.css";

/** 연습 주제 직접 선택 → 반복 훈련 세션(1문항) 생성 */
export function PracticePicker({ targetAirlineId, voiceConsented, demo }: { targetAirlineId: string | null; voiceConsented: boolean; demo: boolean }) {
  const id = useId();
  const router = useRouter();
  const cats = useMemo(() => [...new Set(questions.map((q) => q.category))].filter((c) => c !== "intro") as QuestionCategory[], []);
  const [cat, setCat] = useState<QuestionCategory>(cats[0]);
  const pool = questions.filter((q) => q.category === cat);
  const [qid, setQid] = useState(pool[0]?.id ?? "");
  const [airline, setAirline] = useState(targetAirlineId ?? enabledAirlines[0].id);
  const [mode, setMode] = useState<"voice" | "text">("voice");
  const [consent, setConsent] = useState(voiceConsented);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const question = questions.find((q) => q.id === qid);

  const start = async () => {
    if (!question) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/interviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ airlineId: airline, type: question.type, inputMode: mode, mode: "practice", questionIds: [question.id], voiceConsent: mode === "voice" ? consent : undefined }),
    });
    const j = await res.json().catch(() => null);
    if (!res.ok) {
      setError(j?.error?.message ?? "연습을 시작하지 못했어요.");
      setBusy(false);
      return;
    }
    router.push(`/interview/${j.session.id}`);
  };

  return (
    <div className={s.picker}>
      <div className={s.pickField}>
        <label htmlFor={`${id}-c`}>질문 유형</label>
        <select
          id={`${id}-c`}
          className={f.select}
          value={cat}
          onChange={(e) => {
            const c = e.target.value as QuestionCategory;
            setCat(c);
            setQid(questions.find((q) => q.category === c)?.id ?? "");
          }}
        >
          {cats.map((c) => (
            <option key={c} value={c}>
              {categoryLabels[c]}
            </option>
          ))}
        </select>
      </div>
      <div className={s.pickField}>
        <label htmlFor={`${id}-q`}>질문</label>
        <select id={`${id}-q`} className={f.select} value={qid} onChange={(e) => setQid(e.target.value)}>
          {pool.map((q) => (
            <option key={q.id} value={q.id}>
              {q.text}
            </option>
          ))}
        </select>
      </div>
      <div className={s.pickRow}>
        <div className={s.pickField}>
          <label htmlFor={`${id}-a`}>항공사</label>
          <select id={`${id}-a`} className={f.select} value={airline} onChange={(e) => setAirline(e.target.value)}>
            {enabledAirlines.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div className={s.pickField}>
          <label htmlFor={`${id}-m`}>답변 방식</label>
          <select id={`${id}-m`} className={f.select} value={mode} onChange={(e) => setMode(e.target.value as "voice" | "text")}>
            <option value="voice">음성</option>
            <option value="text">텍스트</option>
          </select>
        </div>
      </div>
      {mode === "voice" && !voiceConsented ? (
        <label className={s.consent}>
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          음성 녹음 보관·처리에 동의해요 (필수)
        </label>
      ) : null}
      <p className={s.muted}>공통 연습 질문이에요. 항공사별 실제 기출이나 검수된 질문이 아니에요.</p>
      {error ? (
        <p role="alert" className={f.err}>
          {error}
        </p>
      ) : null}
      <Button onClick={start} disabled={demo || busy || !question || (mode === "voice" && !consent)} icon="arrow-right" className={s.wide}>
        {busy ? "준비 중…" : "연습 시작하기"}
      </Button>
    </div>
  );
}
