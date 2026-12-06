import { NextResponse } from "next/server";
import { apiError, readJson } from "@/lib/api";
import { LEGAL_VERSION } from "@/content/legal";
import { clientIp, limitKey, signupLimits } from "@/lib/auth/guard";
import { hashPassword } from "@/lib/auth/password";
import { issueSession } from "@/lib/auth/session";
import { reservedEmailError, reservedUsernameError } from "@/lib/auth/reserved";
import { getAuthStore } from "@/lib/auth/store";
import { normalizeEmail, normalizeUsername, validateAccount } from "@/lib/auth/validation";

/**
 * 회원가입. 서버에서 다시 검증한다: 형식·비밀번호 규칙·확인 일치·필수 동의·중복.
 * 계정과 동의 기록은 한 트랜잭션으로 저장하고, 성공하면 바로 로그인 세션을 발급한다.
 */
export async function POST(req: Request) {
  const store = getAuthStore();
  if (!store) return apiError("UNAVAILABLE", "지금은 가입할 수 없어요.", 503);

  let body: Record<string, unknown>;
  try {
    body = (await readJson(req, 4_000)) as Record<string, unknown>;
  } catch {
    return apiError("BAD_REQUEST", "요청 형식이 올바르지 않아요.", 400);
  }
  const str = (k: string) => (typeof body[k] === "string" ? (body[k] as string) : "");
  const input = { email: str("email"), username: str("username"), password: str("password"), passwordConfirm: str("passwordConfirm") };
  const errors = validateAccount(input);
  const reservedEmail = !errors.email && reservedEmailError(normalizeEmail(input.email));
  const reservedName = !errors.username && reservedUsernameError(normalizeUsername(input.username));
  if (reservedEmail) errors.email = reservedEmail;
  if (reservedName) errors.username = reservedName;
  if (Object.keys(errors).length) return NextResponse.json({ error: { code: "INVALID_INPUT", message: "입력한 정보를 확인해 주세요.", fields: errors } }, { status: 400 });

  const consents = (body.consents && typeof body.consents === "object" ? body.consents : {}) as Record<string, unknown>;
  if (consents.terms !== true || consents.privacy_collection !== true)
    return apiError("CONSENT_REQUIRED", "필수 약관에 동의해 주세요.", 400);

  const ipKey = limitKey("signup-ip", clientIp(req));
  if ((await store.getAttempts(ipKey, signupLimits.perIp.windowSec)) >= signupLimits.perIp.max)
    return apiError("RATE_LIMITED", "가입 요청이 많아요. 잠시 후 다시 시도해 주세요.", 429);
  await store.addAttempt(ipKey, signupLimits.perIp.windowSec);

  const result = await store.createAccount({
    email: normalizeEmail(input.email),
    username: normalizeUsername(input.username),
    passwordHash: await hashPassword(input.password),
    consents: [
      { purpose: "terms", version: LEGAL_VERSION, agreed: true },
      { purpose: "privacy_collection", version: LEGAL_VERSION, agreed: true },
      { purpose: "marketing", version: LEGAL_VERSION, agreed: consents.marketing === true },
    ],
  });
  if (!result.ok) {
    const fields = result.conflict === "email" ? { email: "이미 가입된 이메일이에요." } : { username: "이미 사용 중인 아이디예요." };
    return NextResponse.json({ error: { code: "DUPLICATE", message: "이미 사용 중인 정보가 있어요.", fields } }, { status: 409 });
  }

  const res = NextResponse.json({ ok: true, username: result.user.username }, { status: 201 });
  await issueSession(store, res, req, result.user.id, false);
  return res;
}
