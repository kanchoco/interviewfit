"use client";

import { useId, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { enabledAirlines, matchedAlias, searchAirlines } from "@/config/airlines";
import s from "./interview.module.css";

/** 항공사 단일 선택 (검색 + 별칭). 공식 로고 대신 공통 plane 아이콘 */
export function AirlinePicker({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const searchId = useId();
  const list = useMemo(() => searchAirlines(query), [query]);

  return (
    <fieldset className={s.fieldset}>
      <legend className={s.legend}>
        <Icon name="plane" size={20} /> 항공사 선택
      </legend>
      <div className={s.searchRow}>
        <label htmlFor={searchId} className="sr-only">
          항공사 검색
        </label>
        <span className={s.searchBox}>
          <Icon name="search" size={17} />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="항공사 검색 (예: 티웨이)"
            autoComplete="off"
          />
        </span>
        <span className={s.muted}>모두 국내 항공사 · {enabledAirlines.length}곳</span>
      </div>
      {list.length === 0 ? (
        <p className={s.muted} role="status">
          검색 결과가 없어요.
        </p>
      ) : (
        <div className={s.airlineGrid} role="radiogroup" aria-label="항공사">
          {list.map((a) => {
            const alias = matchedAlias(a, query);
            return (
              <label key={a.id} className={`${s.choice} ${value === a.id ? s.choiceOn : ""}`}>
                <input type="radio" name="airline" value={a.id} checked={value === a.id} onChange={() => onChange(a.id)} />
                <Icon name="plane" size={17} className={s.choiceIcon} />
                <span>
                  {a.name}
                  {alias ? <small className={s.alias}>구 {alias}</small> : null}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </fieldset>
  );
}
