import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { demoAccountAllowed } from "./environment";
import { SESSION_COOKIE, hashToken, isTokenShape } from "./session";
import { getAuthStore } from "./store";

/**
 * 현재 로그인 사용자 (서버 전용).
 * 쿠키의 세션 토큰 → DB 세션(만료 확인) → 계정(비활성·발표용 계정 허용 여부 확인) 순서로 검증한다.
 */
export type AppUser = { id: string; username: string; email: string; isDemo: boolean; emailVerified: boolean; createdAt: string };

export const getCurrentUser = cache(async (): Promise<AppUser | null> => {
  const store = getAuthStore();
  if (!store) return null;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!isTokenShape(token)) return null;
  const session = await store.getSession(hashToken(token));
  if (!session || Date.parse(session.expiresAt) <= Date.now()) return null;
  const user = await store.getUser(session.userId);
  if (!user || user.disabledAt) return null;
  if (user.isDemo && !demoAccountAllowed((await headers()).get("host"))) return null;
  return { id: user.id, username: user.username, email: user.email, isDemo: user.isDemo, emailVerified: !!user.emailVerifiedAt, createdAt: user.createdAt };
});

export { SESSION_COOKIE };
