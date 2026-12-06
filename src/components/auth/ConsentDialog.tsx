"use client";

import { useEffect, useRef } from "react";
import { Icon } from "@/components/ui/Icon";
import { draftNotice, type LegalDoc } from "@/content/legal";
import { LegalBody } from "./LegalBody";
import s from "./auth.module.css";

/** 약관 상세 보기. 네이티브 dialog(모달, ESC로 닫힘, 포커스 가둠) */
export function ConsentDialog({ doc, onClose, onAgree }: { doc: LegalDoc | null; onClose: () => void; onAgree?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (doc && !d.open) d.showModal();
    if (!doc && d.open) d.close();
  }, [doc]);

  return (
    <dialog ref={ref} className={s.dialog} aria-labelledby="consent-dialog-title" onClose={onClose} onCancel={onClose}>
      {doc ? (
        <div className={s.dialogInner}>
          <div className={s.dialogHead}>
            <h2 id="consent-dialog-title">{doc.title}</h2>
            <button type="button" className={s.chevronBtn} onClick={onClose} aria-label="닫기">
              <Icon name="close" size={20} />
            </button>
          </div>
          <div className={s.dialogBody}>
            <p className={s.draft}>{draftNotice}</p>
            <LegalBody blocks={doc.blocks} />
          </div>
          <div className={s.dialogFoot}>
            <button type="button" className={s.ghostBtn} onClick={onClose}>
              닫기
            </button>
            {onAgree ? (
              <button
                type="button"
                className={s.primary}
                onClick={() => {
                  onAgree();
                  onClose();
                }}
              >
                동의
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
