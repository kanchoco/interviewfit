/** 계정·세션 저장소 인터페이스. 파일(개발)과 Supabase(Postgres) 구현이 있다 */

export type UserRecord = {
  id: string;
  email: string;
  username: string;
  passwordHash: string;
  emailVerifiedAt: string | null;
  isDemo: boolean;
  createdAt: string;
  disabledAt: string | null;
};

export const accountConsentPurposes = ["terms", "privacy_collection", "marketing"] as const;
export type AccountConsentPurpose = (typeof accountConsentPurposes)[number];

export type AccountConsent = {
  userId: string;
  purpose: AccountConsentPurpose;
  version: string;
  agreed: boolean;
  decidedAt: string;
};

export type SessionRecord = { tokenHash: string; userId: string; remember: boolean; createdAt: string; expiresAt: string };

export type CreateAccountResult = { ok: true; user: UserRecord } | { ok: false; conflict: "email" | "username" };

export interface AuthStore {
  readonly kind: "file" | "supabase";
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserByUsername(username: string): Promise<UserRecord | null>;
  getUser(id: string): Promise<UserRecord | null>;
  /** 계정과 가입 동의를 한 트랜잭션으로 저장. 이메일/아이디 중복이면 conflict */
  createAccount(input: { email: string; username: string; passwordHash: string; consents: Omit<AccountConsent, "userId" | "decidedAt">[] }): Promise<CreateAccountResult>;
  /** 시드 전용: 발표용 계정을 만들거나 비밀번호를 갱신한다. 같은 아이디/이메일의 일반 계정이 있으면 예외 */
  upsertDemoUser(input: { email: string; username: string; passwordHash: string }): Promise<UserRecord>;
  deleteUser(id: string): Promise<void>;

  createSession(s: SessionRecord): Promise<void>;
  getSession(tokenHash: string): Promise<SessionRecord | null>;
  deleteSession(tokenHash: string): Promise<void>;
  deleteUserSessions(userId: string): Promise<void>;

  /** 창 안의 시도 횟수 (창이 지났으면 0) */
  getAttempts(key: string, windowSec: number): Promise<number>;
  /** 시도 1회 추가 후 창 안의 횟수 반환 */
  addAttempt(key: string, windowSec: number): Promise<number>;
  clearAttempts(key: string): Promise<void>;

  listAccountConsents(userId: string): Promise<AccountConsent[]>;
  setAccountConsent(userId: string, purpose: AccountConsentPurpose, agreed: boolean, version: string): Promise<AccountConsent>;
}

export class DemoAccountConflictError extends Error {
  constructor(what: "email" | "username") {
    super(`발표용 계정과 같은 ${what === "email" ? "이메일" : "아이디"}의 일반 계정이 있어 시드를 중단했어요. 다른 계정을 덮어쓰지 않아요.`);
  }
}
