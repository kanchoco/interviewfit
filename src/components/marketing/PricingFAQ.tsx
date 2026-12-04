"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import type { FaqItem } from "@/content/pricing";
import styles from "./PricingFAQ.module.css";

/**
 * 접근 가능한 아코디언. 각 질문은 button(aria-expanded, aria-controls)이고
 * 답변 패널은 role="region" + aria-labelledby로 연결된다. 여러 개를 동시에 열 수 있다.
 */
export function PricingFAQ({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<Set<string>>(() => new Set());

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <ul className={styles.list}>
      {items.map((item) => {
        const expanded = open.has(item.id);
        const btnId = `${item.id}-button`;
        const panelId = `${item.id}-panel`;
        return (
          <li key={item.id} className={`${styles.item} ${expanded ? styles.open : ""}`}>
            <h3 className={styles.q}>
              <button
                id={btnId}
                type="button"
                className={styles.button}
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
              >
                <span className={styles.qMark} aria-hidden="true">
                  Q.
                </span>
                <span className={styles.qText}>{item.question}</span>
                <Icon name="chevron-down" size={20} className={styles.chevron} />
              </button>
            </h3>
            <div id={panelId} role="region" aria-labelledby={btnId} className={styles.panel} hidden={!expanded}>
              <p>{item.answer}</p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
