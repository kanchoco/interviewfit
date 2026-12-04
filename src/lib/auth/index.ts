import "server-only";
import { cookies } from "next/headers";

/**
 * 인증.
 * 이 저장소에는 아직 실제 인증 공급자(회원가입/로그인)가 없다.
 * - 개발 환경(NODE_ENV !== "production")에서만 로컬 개발 계정을 허용한다.
 * - 운영 환경에서는 항상 비로그인으로 처리하므로 앱 영역에 접근할 수 없다 (우회 불가).
 * 실제 공급자를 붙일 때 getCurrentUser만 교체한다.
 */
export const DEV_SESSION_COOKIE = "if_dev_uid";
export const DEMO_COOKIE = "if_demo";

export type AppUser = { id: string; source: "dev" };

export function devAuthEnabled(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.AUTH_MODE !== "disabled";
}

const DEV_ID_RE = /^dev_[a-f0-9-]{36}$/;

export function isDevUserId(v: string | undefined): v is string {
  return !!v && DEV_ID_RE.test(v);
}

export async function getCurrentUser(): Promise<AppUser | null> {
  if (!devAuthEnabled()) return null;
  const id = (await cookies()).get(DEV_SESSION_COOKIE)?.value;
  return isDevUserId(id) ? { id, source: "dev" } : null;
}

export async function isDemoMode(): Promise<boolean> {
  return (await cookies()).get(DEMO_COOKIE)?.value === "1";
}
