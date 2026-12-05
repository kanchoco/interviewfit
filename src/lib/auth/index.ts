import "server-only";
import { cookies } from "next/headers";

/**
 * 인증 (회원가입·로그인 공급자 없음)
 *
 * AUTH_MODE
 * - "test-account": 과제·시연용. 로그인 화면의 "테스트 계정으로 시작"으로 고정된 테스트 계정(TEST_ACCOUNT_ID) 하나를 사용한다.
 *                   운영 빌드에서도 동작하므로 실제 사용자 서비스에는 쓰지 않는다.
 * - "dev" (개발 기본값): 브라우저마다 새 로컬 계정. NODE_ENV=production에서는 꺼진다.
 * - "disabled": 앱 영역 차단.
 * 실제 회원가입을 붙일 때 getCurrentUser만 교체한다.
 */
export const SESSION_COOKIE = "if_session";
export const DEMO_COOKIE = "if_demo";

export type AuthMode = "test-account" | "dev" | "disabled";
export type AppUser = { id: string; source: "test" | "dev" };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const DEFAULT_TEST_ACCOUNT_ID = "00000000-0000-4000-8000-000000000001";

export function authMode(): AuthMode {
  const m = process.env.AUTH_MODE;
  if (m === "test-account") return "test-account";
  if (m === "disabled") return "disabled";
  return process.env.NODE_ENV !== "production" ? "dev" : "disabled";
}

export function testAccountId(): string {
  const id = process.env.TEST_ACCOUNT_ID ?? DEFAULT_TEST_ACCOUNT_ID;
  if (!UUID_RE.test(id)) throw new Error("TEST_ACCOUNT_ID는 UUID 형식이어야 해요.");
  return id;
}

/** 로그인 화면에서 시작 버튼을 보여줄지 */
export function loginAvailable(): boolean {
  return authMode() !== "disabled";
}

/** 세션 쿠키 값: 테스트 계정은 "test", 개발 계정은 UUID */
export function newSessionValue(): string {
  return authMode() === "test-account" ? "test" : crypto.randomUUID();
}

export async function getCurrentUser(): Promise<AppUser | null> {
  const mode = authMode();
  if (mode === "disabled") return null;
  const v = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!v) return null;
  if (mode === "test-account") return v === "test" ? { id: testAccountId(), source: "test" } : null;
  return UUID_RE.test(v) ? { id: v, source: "dev" } : null;
}

export async function isDemoMode(): Promise<boolean> {
  return (await cookies()).get(DEMO_COOKIE)?.value === "1";
}
