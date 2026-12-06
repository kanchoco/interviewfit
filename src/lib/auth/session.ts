import "server-only";
import { createHash, randomBytes } from "crypto";
import type { NextResponse } from "next/server";
import type { AuthStore } from "./store";

/**
 * 로그인 세션
 * - 쿠키에는 무작위 토큰(32바이트)만, DB에는 토큰의 SHA-256 해시만 저장
 * - HttpOnly, SameSite=Lax, HTTPS에서는 Secure
 * - 로그인 상태 유지 OFF: 브라우저 세션 쿠키 + 서버 만료 12시간
 * - 로그인 상태 유지 ON: 30일
 * - 로그인할 때마다 새 토큰 발급(세션 회전), 기존 토큰은 폐기
 */
export const SESSION_COOKIE = "if_session";
export const SHORT_TTL_MS = 12 * 60 * 60 * 1000;
export const LONG_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export function secureCookies(req: Request): boolean {
  const proto = req.headers.get("x-forwarded-proto") ?? new URL(req.url).protocol.replace(":", "");
  return proto === "https";
}

export async function issueSession(store: AuthStore, res: NextResponse, req: Request, userId: string, remember: boolean, previousToken?: string) {
  if (previousToken) await store.deleteSession(hashToken(previousToken)).catch(() => undefined);
  const token = randomBytes(32).toString("base64url");
  const ttl = remember ? LONG_TTL_MS : SHORT_TTL_MS;
  const now = Date.now();
  await store.createSession({
    tokenHash: hashToken(token),
    userId,
    remember,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ttl).toISOString(),
  });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookies(req),
    path: "/",
    ...(remember ? { maxAge: Math.floor(ttl / 1000) } : {}),
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 0 });
}

const TOKEN_RE = /^[A-Za-z0-9_-]{43}$/;
export const isTokenShape = (v: string | undefined): v is string => !!v && TOKEN_RE.test(v);
