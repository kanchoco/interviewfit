import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { apiError, readJson } from "@/lib/api";
import { safeNextPath } from "@/config/routes";
import { demoAccountAllowed } from "@/lib/auth/environment";
import { clientIp, limitKey, loginLimits } from "@/lib/auth/guard";
import { burnPasswordCheck, verifyPassword } from "@/lib/auth/password";
import { SESSION_COOKIE, issueSession } from "@/lib/auth/session";
import { getAuthStore } from "@/lib/auth/store";
import { notifyLoginLimited } from "@/lib/notifications/service";
import { normalizeLoginId } from "@/lib/auth/validation";

const GENERIC = "아이디(이메일) 또는 비밀번호를 확인해 주세요.";
const LIMITED = "로그인 시도가 많아요. 잠시 후 다시 시도해 주세요.";

/** 이메일 또는 아이디 + 비밀번호 로그인. 실패 사유(계정 없음/비밀번호 틀림)를 구분해 알려주지 않는다 */
export async function POST(req: Request) {
  const store = getAuthStore();
  if (!store) return apiError("UNAVAILABLE", "지금은 로그인할 수 없어요.", 503);

  let body: Record<string, unknown>;
  try {
    body = (await readJson(req, 4_000)) as Record<string, unknown>;
  } catch {
    return apiError("BAD_REQUEST", "요청 형식이 올바르지 않아요.", 400);
  }
  const loginId = normalizeLoginId(body.loginId);
  const password = typeof body.password === "string" ? body.password.slice(0, 256) : "";
  const remember = body.remember === true;
  if (!loginId || !password) return apiError("INVALID_CREDENTIALS", GENERIC, 401);

  const idKey = limitKey("login-id", loginId);
  const ipKey = limitKey("login-ip", clientIp(req));
  const [idCount, ipCount] = await Promise.all([
    store.getAttempts(idKey, loginLimits.perId.windowSec),
    store.getAttempts(ipKey, loginLimits.perIp.windowSec),
  ]);
  if (idCount >= loginLimits.perId.max || ipCount >= loginLimits.perIp.max) return apiError("RATE_LIMITED", LIMITED, 429);

  const user = loginId.includes("@") ? await store.findUserByEmail(loginId) : await store.findUserByUsername(loginId);
  let ok = false;
  if (user) ok = await verifyPassword(password, user.passwordHash);
  else await burnPasswordCheck(password);

  // 비활성 계정, 공개 환경의 발표용 계정은 비밀번호가 맞아도 같은 실패 응답
  const allowed = !!user && ok && !user.disabledAt && (!user.isDemo || demoAccountAllowed(req.headers.get("host")));
  if (!allowed || !user) {
    const [idAttempts] = await Promise.all([store.addAttempt(idKey, loginLimits.perId.windowSec), store.addAttempt(ipKey, loginLimits.perIp.windowSec)]);
    // 실제 계정에 대한 실패가 제한 횟수에 닿으면 계정 보안 알림 (응답은 동일하게 유지해 계정 존재를 드러내지 않음)
    if (user && idAttempts === loginLimits.perId.max) await notifyLoginLimited(user.id);
    return apiError("INVALID_CREDENTIALS", GENERIC, 401);
  }

  await store.clearAttempts(idKey);
  const res = NextResponse.json({ ok: true, next: safeNextPath(typeof body.next === "string" ? body.next : null) });
  const previous = (await cookies()).get(SESSION_COOKIE)?.value;
  await issueSession(store, res, req, user.id, remember, previous);
  return res;
}
