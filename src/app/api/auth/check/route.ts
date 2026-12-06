import { NextResponse } from "next/server";
import { apiError, readJson } from "@/lib/api";
import { clientIp, limitKey, signupLimits } from "@/lib/auth/guard";
import { reservedEmailError, reservedUsernameError } from "@/lib/auth/reserved";
import { getAuthStore } from "@/lib/auth/store";
import { normalizeEmail, normalizeUsername, validateEmail, validateUsername } from "@/lib/auth/validation";

/** 회원가입 1단계: 이메일·아이디 형식과 중복 여부 확인 (최종 검증은 가입 요청에서 다시 한다) */
export async function POST(req: Request) {
  const store = getAuthStore();
  if (!store) return apiError("UNAVAILABLE", "지금은 가입할 수 없어요.", 503);
  const key = limitKey("signup-check", clientIp(req));
  if ((await store.addAttempt(key, signupLimits.checkPerIp.windowSec)) > signupLimits.checkPerIp.max)
    return apiError("RATE_LIMITED", "요청이 많아요. 잠시 후 다시 시도해 주세요.", 429);

  let body: Record<string, unknown>;
  try {
    body = (await readJson(req, 2_000)) as Record<string, unknown>;
  } catch {
    return apiError("BAD_REQUEST", "요청 형식이 올바르지 않아요.", 400);
  }
  const email = normalizeEmail(body.email);
  const username = normalizeUsername(body.username);
  const errors: Record<string, string> = {};
  const ev = validateEmail(email) ?? reservedEmailError(email);
  const uv = validateUsername(username) ?? reservedUsernameError(username);
  if (ev) errors.email = ev;
  else if (await store.findUserByEmail(email)) errors.email = "이미 가입된 이메일이에요.";
  if (uv) errors.username = uv;
  else if (await store.findUserByUsername(username)) errors.username = "이미 사용 중인 아이디예요.";
  return NextResponse.json({ ok: Object.keys(errors).length === 0, errors });
}
