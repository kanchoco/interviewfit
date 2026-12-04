"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { experienceLimits, starLabels, type Experience, type ExperienceInput } from "@/domain/experience";
import s from "./experiences.module.css";

type Props = {
  initial?: Experience | null;
  onCancel: () => void;
  onSaved: (e: Experience) => void;
};

/** 경험 카드 작성/수정. 입력값은 그대로 저장되는 원본이며 AI 제안과 섞지 않는다 */
export function ExperienceForm({ initial, onCancel, onSaved }: Props) {
  const uid = useId();
  const [v, setV] = useState<ExperienceInput>({
    title: initial?.title ?? "",
    tags: initial?.tags ?? [],
    situation: initial?.situation ?? "",
    task: initial?.task ?? "",
    action: initial?.action ?? "",
    result: initial?.result ?? "",
    lesson: initial?.lesson ?? "",
  });
  const [tagText, setTagText] = useState((initial?.tags ?? []).join(", "));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const set = (k: keyof ExperienceInput, val: string) => setV((x) => ({ ...x, [k]: val }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFormError(null);
    const body = { ...v, tags: tagText.split(",").map((t) => t.trim()).filter(Boolean) };
    const res = await fetch(initial ? `/api/experiences/${initial.id}` : "/api/experiences", {
      method: initial ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await res.json().catch(() => null);
    setBusy(false);
    if (!res.ok) {
      setErrors(j?.error?.fields ?? {});
      setFormError(j?.error?.message ?? "저장하지 못했어요.");
      return;
    }
    onSaved(j.experience);
  };

  return (
    <form className={s.form} onSubmit={submit} noValidate aria-labelledby={`${uid}-title`}>
      <h2 id={`${uid}-title`} className={s.formTitle}>
        {initial ? "경험 카드 수정" : "새 경험 카드"}
      </h2>
      <div className={s.field}>
        <label htmlFor={`${uid}-t`}>
          제목 <span className={s.req}>(필수)</span>
        </label>
        <input
          id={`${uid}-t`}
          className={s.input}
          value={v.title}
          maxLength={experienceLimits.title}
          onChange={(e) => set("title", e.target.value)}
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? `${uid}-te` : undefined}
          placeholder="예: 카페 아르바이트 경험"
        />
        {errors.title ? (
          <p id={`${uid}-te`} className={s.err}>
            {errors.title}
          </p>
        ) : null}
      </div>
      <div className={s.field}>
        <label htmlFor={`${uid}-tags`}>태그</label>
        <input id={`${uid}-tags`} className={s.input} value={tagText} onChange={(e) => setTagText(e.target.value)} placeholder="쉼표로 구분 (예: 고객 응대, 팀워크)" />
      </div>
      <fieldset className={s.starFields} aria-describedby={errors.star ? `${uid}-se` : undefined}>
        <legend>STAR (하나 이상 입력)</legend>
        {starLabels.map((st) => (
          <div key={st.key} className={s.field}>
            <label htmlFor={`${uid}-${st.key}`}>
              <b className={s.letter}>{st.letter}</b> {st.label}
            </label>
            <textarea
              id={`${uid}-${st.key}`}
              className={s.textarea}
              rows={3}
              maxLength={experienceLimits.field}
              value={v[st.key]}
              onChange={(e) => set(st.key, e.target.value)}
              placeholder={st.hint}
            />
          </div>
        ))}
        {errors.star ? (
          <p id={`${uid}-se`} className={s.err}>
            {errors.star}
          </p>
        ) : null}
      </fieldset>
      <div className={s.field}>
        <label htmlFor={`${uid}-lesson`}>배운 점</label>
        <textarea id={`${uid}-lesson`} className={s.textarea} rows={2} maxLength={experienceLimits.field} value={v.lesson} onChange={(e) => set("lesson", e.target.value)} placeholder="이 경험으로 무엇을 배웠나요?" />
      </div>
      {formError ? (
        <p role="alert" className={s.err}>
          {formError}
        </p>
      ) : null}
      <div className={s.formActions}>
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          취소
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "저장 중…" : "저장"}
        </Button>
      </div>
    </form>
  );
}
