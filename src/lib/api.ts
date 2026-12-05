import "server-only";
import { NextResponse } from "next/server";
import { getViewer, type Viewer } from "./viewer";

export function apiError(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

/** 로그인 확인. 실패 시 401 응답을 반환 */
export async function requireViewer(opts: { write?: boolean } = {}): Promise<Viewer | NextResponse> {
  const viewer = await getViewer();
  if (!viewer) return apiError("UNAUTHENTICATED", "로그인이 필요해요.", 401);
  if (opts.write && viewer.demo) return apiError("DEMO_READ_ONLY", "데모 모드에서는 저장할 수 없어요. 설정에서 데모 모드를 끄고 이용해 주세요.", 409);
  return viewer;
}

export const isResponse = (v: unknown): v is NextResponse => v instanceof NextResponse;

/* 간단한 사용자별 요청 제한 (프로세스 메모리, 개발용). 운영에서는 공유 저장소 기반으로 교체 */
const buckets = new Map<string, { count: number; resetAt: number }>();
export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  b.count++;
  return b.count <= limit;
}

export async function readJson(req: Request, maxBytes = 32_000): Promise<unknown> {
  const text = await req.text();
  if (text.length > maxBytes) throw new Error("too large");
  return text ? JSON.parse(text) : {};
}
