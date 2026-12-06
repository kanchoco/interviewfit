import type { LegalBlock } from "@/content/legal";
import s from "./auth.module.css";

/** 약관 본문 렌더링 (가입 dialog와 공개 약관 페이지 공용) */
export function LegalBody({ blocks }: { blocks: LegalBlock[] }) {
  return (
    <div className={s.legal}>
      {blocks.map((b, i) => {
        if (b.type === "p") return <p key={i}>{b.text}</p>;
        if (b.type === "list")
          return (
            <ul key={i}>
              {b.items.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          );
        return (
          <div key={i} className={s.tableScroll}>
            <table>
              <thead>
                <tr>
                  {b.head.map((h) => (
                    <th key={h} scope="col">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((c, ci) => (
                      <td key={ci}>{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
