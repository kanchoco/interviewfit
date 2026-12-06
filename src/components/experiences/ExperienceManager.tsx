"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { EmptyState, Pill } from "@/components/app/ui";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { routes } from "@/config/routes";
import { matchesExperience, starLabels, type Experience } from "@/domain/experience";
import { ExperienceCard } from "./ExperienceCard";
import { ExperienceFilters } from "./ExperienceFilters";
import { ExperienceForm } from "./ExperienceForm";
import s from "./experiences.module.css";

type Mode = { kind: "view" } | { kind: "create" } | { kind: "edit"; id: string };

/** 경험 카드 목록·선택·작성·수정·삭제 */
export function ExperienceManager({ initial, startNew }: { initial: Experience[]; startNew: boolean }) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [selectedId, setSelectedId] = useState<string | null>(initial[0]?.id ?? null);
  const [mode, setMode] = useState<Mode>(startNew ? { kind: "create" } : { kind: "view" });
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const tags = useMemo(() => [...new Set(items.flatMap((e) => e.tags))], [items]);
  const filtered = items.filter((e) => matchesExperience(e, query) && (!tag || e.tags.includes(tag)));
  const selected = items.find((e) => e.id === selectedId) ?? null;

  useEffect(() => {
    if (confirmDelete) confirmRef.current?.focus();
  }, [confirmDelete]);

  const saved = (e: Experience) => {
    setItems((prev) => [e, ...prev.filter((x) => x.id !== e.id)]);
    setSelectedId(e.id);
    setMode({ kind: "view" });
    setToast(mode.kind === "edit" ? "경험 카드를 수정했어요." : "경험 카드를 저장했어요.");
    router.refresh();
  };

  const remove = async () => {
    if (!selected) return;
    setDeleteError(null);
    const res = await fetch(`/api/experiences/${selected.id}`, { method: "DELETE" });
    if (!res.ok) {
      const j = await res.json().catch(() => null);
      setDeleteError(j?.error?.message ?? "삭제하지 못했어요.");
      return;
    }
    const rest = items.filter((x) => x.id !== selected.id);
    setItems(rest);
    setSelectedId(rest[0]?.id ?? null);
    setConfirmDelete(false);
    setToast("경험 카드를 삭제했어요.");
    router.refresh();
  };

  const editing = mode.kind === "edit" ? items.find((x) => x.id === mode.id) ?? null : null;

  return (
    <div className={s.layout}>
      <section className={s.listPane} aria-labelledby="exp-list-title">
        <div className={s.paneHead}>
          <h2 id="exp-list-title">내 경험 카드 ({items.length})</h2>
        </div>
        <ExperienceFilters query={query} onQuery={setQuery} tags={tags} tag={tag} onTag={setTag} />
        {items.length === 0 ? (
          <EmptyState icon="folder" title="아직 경험 카드가 없어요" description="아르바이트, 봉사활동, 팀 프로젝트처럼 면접에서 꺼낼 경험을 정리해 보세요." />
        ) : filtered.length === 0 ? (
          <p className={s.noMatch} role="status">
            조건에 맞는 경험 카드가 없어요.
          </p>
        ) : (
          <ul className={s.list}>
            {filtered.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  className={`${s.item} ${e.id === selectedId && mode.kind === "view" ? s.itemOn : ""}`}
                  aria-pressed={e.id === selectedId}
                  onClick={() => {
                    setSelectedId(e.id);
                    setMode({ kind: "view" });
                    setConfirmDelete(false);
                  }}
                >
                  <Icon name="folder" size={18} />
                  <span>
                    <b>{e.title}</b>
                    {e.tags.length || e.isSample ? (
                      <small>
                        {e.tags.map((t) => `#${t}`).join(" ")}
                        {e.isSample ? `${e.tags.length ? " · " : ""}샘플` : ""}
                      </small>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={s.detailPane} aria-live="polite">
        {toast ? (
          <p className={s.toast} role="status">
            {toast}
          </p>
        ) : null}
        {mode.kind === "create" || editing ? (
          <ExperienceForm initial={editing} onCancel={() => setMode({ kind: "view" })} onSaved={saved} />
        ) : selected ? (
          <>
            <div className={s.paneHead}>
              <h2>
                <Icon name="folder" size={19} /> {selected.title}
                {selected.isSample ? <Pill tone="planned">샘플</Pill> : null}
              </h2>
              <div className={s.headActions}>
                <Button size="sm" variant="secondary" icon="pen" iconFirst onClick={() => setMode({ kind: "edit", id: selected.id })}>
                  수정
                </Button>
                <Button size="sm" variant="secondary" icon="trash" iconFirst onClick={() => setConfirmDelete(true)}>
                  삭제
                </Button>
              </div>
            </div>
            {confirmDelete ? (
              <div className={s.confirm} role="alertdialog" aria-labelledby="del-title" aria-describedby="del-desc">
                <p id="del-title">
                  <b>‘{selected.title}’ 카드를 삭제할까요?</b>
                </p>
                <p id="del-desc">삭제하면 되돌릴 수 없어요. 이미 진행한 면접 기록은 그대로 남아요.</p>
                {deleteError ? <p className={s.err}>{deleteError}</p> : null}
                <div className={s.formActions}>
                  <Button variant="secondary" size="sm" onClick={() => setConfirmDelete(false)}>
                    취소
                  </Button>
                  <button ref={confirmRef} type="button" className={s.dangerBtn} onClick={remove}>
                    삭제
                  </button>
                </div>
              </div>
            ) : null}
            <ExperienceCard e={selected} />
            <div className={s.develop}>
              <p className={s.developTitle}>
                <Icon name="sparkles" size={17} /> 면접 답변으로 발전시키기
              </p>
              <p className={s.developDesc}>내가 입력한 내용만으로 만든 답변 뼈대예요. AI 제안이 아니며, 없는 내용은 덧붙이지 않아요.</p>
              <ol className={s.skeleton}>
                {starLabels.map((st) => (
                  <li key={st.key}>
                    <b>{st.label}</b> {selected[st.key] || "— (입력하면 채워져요)"}
                  </li>
                ))}
                {selected.lesson ? (
                  <li>
                    <b>마무리</b> {selected.lesson}
                  </li>
                ) : null}
              </ol>
              <ButtonLink href={routes.interviewSetup} size="sm" icon="arrow-right">
                맞춤 면접으로 연습하기
              </ButtonLink>
            </div>
          </>
        ) : (
          <EmptyState icon="file" title="경험 카드를 선택하거나 새로 작성해 주세요." />
        )}
      </section>

      {mode.kind === "view" ? (
        <div className={s.fabRow}>
          <Button icon="plus" iconFirst onClick={() => setMode({ kind: "create" })}>
            새 경험 카드 작성
          </Button>
        </div>
      ) : null}
    </div>
  );
}
