import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, clearSessionCookie, hashToken, isTokenShape } from "@/lib/auth/session";
import { getAuthStore } from "@/lib/auth/store";

/** 서버 세션을 폐기하고 쿠키를 지운다 */
export async function POST() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const store = getAuthStore();
  if (store && isTokenShape(token)) await store.deleteSession(hashToken(token));
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
