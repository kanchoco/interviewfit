/**
 * 일반 회원가입에서 쓸 수 없는 아이디·이메일 (서버 전용: API 라우트에서만 import).
 * 발표용 시드 계정과 운영 예약어를 막는다. 시드 계정은 scripts/seed-demo.ts로만 만든다.
 */
const reservedUsernames = new Set(["admin", "administrator", "root", "system", "support", "interviewfit", "manager", "staff", "test", "demo"]);
const reservedUsernamePattern = /^(testuser|demo)\d*$/;
/** 전송이 불가능한 예약 도메인 (시드 계정 전용) */
const reservedEmailDomains = new Set(["example.invalid", "example.test"]);

export function reservedUsernameError(username: string): string | null {
  return reservedUsernames.has(username) || reservedUsernamePattern.test(username) ? "사용할 수 없는 아이디예요." : null;
}

export function reservedEmailError(email: string): string | null {
  return reservedEmailDomains.has(email.split("@")[1] ?? "") ? "사용할 수 없는 이메일이에요." : null;
}
