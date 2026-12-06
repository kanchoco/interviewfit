/**
 * 회원가입 입력 규칙. 클라이언트(즉시 안내)와 서버(최종 검증)가 같은 함수를 쓴다.
 * 발표용 시드 계정은 이 규칙을 거치지 않고 서버 시드 스크립트로만 만들어진다 (규칙 완화 없음).
 */

export const usernameRule = { min: 4, max: 20, pattern: /^[a-z0-9]{4,20}$/ } as const;
export const passwordRule = { min: 8, max: 128 } as const;
export const emailMax = 254;

// 예약 아이디·도메인(발표용 계정 포함)은 서버 전용 reserved.ts에서 확인한다 (클라이언트 번들에 넣지 않음)

export const normalizeEmail = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");
export const normalizeUsername = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase() : "");
/** 로그인 식별자: '@'가 있으면 이메일, 없으면 아이디 */
export const normalizeLoginId = (v: unknown) => (typeof v === "string" ? v.trim().toLowerCase().slice(0, emailMax) : "");

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;

export function validateEmail(raw: string): string | null {
  const email = normalizeEmail(raw);
  if (!email) return "이메일을 입력해 주세요.";
  if (email.length > emailMax || !emailRe.test(email)) return "이메일 형식을 확인해 주세요.";
  return null;
}

export function validateUsername(raw: string): string | null {
  const username = normalizeUsername(raw);
  if (!username) return "아이디를 입력해 주세요.";
  if (!usernameRule.pattern.test(username)) return "아이디는 영문 소문자와 숫자로 4~20자까지 입력해 주세요.";
  return null;
}

export type PasswordChecks = { length: boolean; letter: boolean; digit: boolean; special: boolean };

export function passwordChecks(pw: string): PasswordChecks {
  return {
    length: pw.length >= passwordRule.min && pw.length <= passwordRule.max,
    letter: /[A-Za-z]/.test(pw),
    digit: /[0-9]/.test(pw),
    special: /[^A-Za-z0-9\s]/.test(pw),
  };
}

export function validatePassword(pw: string, ctx: { username?: string; email?: string } = {}): string | null {
  if (!pw) return "비밀번호를 입력해 주세요.";
  if (pw.length > passwordRule.max) return `비밀번호는 ${passwordRule.max}자 이하로 입력해 주세요.`;
  const c = passwordChecks(pw);
  if (!c.length || !c.letter || !c.digit || !c.special) return "영문, 숫자, 특수문자를 모두 포함해 8자 이상 입력해 주세요.";
  if (/\s/.test(pw)) return "비밀번호에 공백은 쓸 수 없어요.";
  const lower = pw.toLowerCase();
  const user = ctx.username ? normalizeUsername(ctx.username) : "";
  const local = ctx.email ? normalizeEmail(ctx.email).split("@")[0] : "";
  if ((user.length >= 4 && lower.includes(user)) || (local.length >= 4 && lower.includes(local))) return "아이디나 이메일이 들어간 비밀번호는 쓸 수 없어요.";
  return null;
}

export type AccountInput = { email: string; username: string; password: string; passwordConfirm: string };
export type AccountErrors = Partial<Record<keyof AccountInput, string>>;

export function validateAccount(input: AccountInput): AccountErrors {
  const errors: AccountErrors = {};
  const e = validateEmail(input.email);
  if (e) errors.email = e;
  const u = validateUsername(input.username);
  if (u) errors.username = u;
  const p = validatePassword(input.password, { username: input.username, email: input.email });
  if (p) errors.password = p;
  if (!input.passwordConfirm) errors.passwordConfirm = "비밀번호를 한 번 더 입력해 주세요.";
  else if (input.password !== input.passwordConfirm) errors.passwordConfirm = "비밀번호가 일치하지 않아요.";
  return errors;
}
