import type { NotificationRecord } from "./types";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 목록 커서: created_at + id 기반 안정 정렬 */
export function encodeCursor(n: Pick<NotificationRecord, "createdAt" | "id">): string {
  return Buffer.from(`${n.createdAt}|${n.id}`).toString("base64url");
}
export function decodeCursor(c: string | null | undefined): { createdAt: string; id: string } | null {
  if (!c) return null;
  try {
    const [createdAt, id] = Buffer.from(c, "base64url").toString("utf8").split("|");
    if (!createdAt || Number.isNaN(Date.parse(createdAt)) || !UUID_RE.test(id ?? "")) return null;
    return { createdAt: new Date(createdAt).toISOString(), id };
  } catch {
    return null;
  }
}
