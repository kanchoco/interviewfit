import type { Evidence, Habit } from "@/domain/evaluation";
import s from "./reports.module.css";

type Mark = { start: number; end: number; kind: "evidence" | "habit"; title: string };

/**
 * 답변 원문에 근거 구절(파랑)과 언어 습관 후보(주황)를 표시.
 * 색과 함께 밑줄 모양·설명(title, sr-only)으로도 구분한다.
 */
export function EvidenceHighlight({ text, evidence, habits }: { text: string; evidence: Evidence[]; habits: Habit[] }) {
  const marks: Mark[] = [
    ...evidence.map((e) => ({ start: e.startChar, end: e.endChar, kind: "evidence" as const, title: "근거 구절" })),
    ...habits.map((h) => ({ start: h.startChar, end: h.startChar + h.quote.length, kind: "habit" as const, title: "언어 습관 후보" })),
  ]
    .filter((m) => m.start >= 0 && m.end <= text.length && m.end > m.start && text.slice(m.start, m.end).length > 0)
    .sort((a, b) => a.start - b.start || (a.kind === "habit" ? -1 : 1));

  // 겹치는 표시는 앞선 것만 사용
  const parts: React.ReactNode[] = [];
  let pos = 0;
  marks.forEach((m, i) => {
    if (m.start < pos) return;
    if (m.start > pos) parts.push(text.slice(pos, m.start));
    parts.push(
      <mark key={i} className={m.kind === "habit" ? s.markHabit : s.markEvidence} title={m.title}>
        <span className="sr-only">[{m.title}] </span>
        {text.slice(m.start, m.end)}
      </mark>,
    );
    pos = m.end;
  });
  if (pos < text.length) parts.push(text.slice(pos));

  return <p className={s.transcript}>{parts}</p>;
}
