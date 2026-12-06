import "server-only";
import { createHash } from "crypto";

/** 요청 제한 키는 원문(아이디·IP) 대신 해시로 저장한다 */
export const limitKey = (scope: string, value: string) => `${scope}:${createHash("sha256").update(value).digest("hex").slice(0, 40)}`;

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

export const loginLimits = {
  /** 같은 아이디/이메일로 실패 5회 → 15분 대기 (계정 존재 여부와 무관하게 동일) */
  perId: { max: 5, windowSec: 15 * 60 },
  /** 같은 IP에서 실패 30회 → 15분 대기 */
  perIp: { max: 30, windowSec: 15 * 60 },
} as const;

export const signupLimits = {
  /** 같은 IP에서 가입 10회/시간 (자동 테스트 서버만 AUTH_SIGNUP_LIMIT_PER_HOUR로 조정) */
  perIp: { max: Number(process.env.AUTH_SIGNUP_LIMIT_PER_HOUR) || 10, windowSec: 60 * 60 },
  /** 중복 확인 60회/10분 */
  checkPerIp: { max: 60, windowSec: 10 * 60 },
} as const;
