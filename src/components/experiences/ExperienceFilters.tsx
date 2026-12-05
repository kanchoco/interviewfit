"use client";

import { useId } from "react";
import { Icon } from "@/components/ui/Icon";
import s from "./experiences.module.css";

export function ExperienceFilters({ query, onQuery, tags, tag, onTag }: { query: string; onQuery: (v: string) => void; tags: string[]; tag: string | null; onTag: (t: string | null) => void }) {
  const id = useId();
  return (
    <div className={s.filters}>
      <label htmlFor={id} className="sr-only">
        경험 카드 검색
      </label>
      <span className={s.search}>
        <Icon name="search" size={16} />
        <input id={id} type="search" value={query} onChange={(e) => onQuery(e.target.value)} placeholder="제목, 태그, 내용 검색" />
      </span>
      {tags.length ? (
        <div className={s.tagFilter} role="group" aria-label="태그로 거르기">
          <button type="button" aria-pressed={tag === null} className={tag === null ? s.tagOn : s.tagBtn} onClick={() => onTag(null)}>
            전체
          </button>
          {tags.map((t) => (
            <button key={t} type="button" aria-pressed={tag === t} className={tag === t ? s.tagOn : s.tagBtn} onClick={() => onTag(t)}>
              #{t}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
