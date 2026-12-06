"use client";

import { useEffect, useRef } from "react";
import { useNotifications } from "./NotificationsProvider";

/** 상세 화면을 열면 읽음 처리 (소유권은 서버에서 확인). 링크 미리 불러오기로 읽음 처리되지 않도록 화면에 표시된 뒤 실행 */
export function MarkReadOnView({ id, unread }: { id: string; unread: boolean }) {
  const { markRead } = useNotifications();
  const done = useRef(false);
  useEffect(() => {
    if (!unread || done.current) return;
    done.current = true;
    void markRead(id);
  }, [id, unread, markRead]);
  return null;
}
