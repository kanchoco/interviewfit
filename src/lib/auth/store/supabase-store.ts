import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { DemoAccountConflictError, type AccountConsent, type AuthStore, type SessionRecord, type UserRecord } from "./types";

/** Supabase(Postgres) 계정 저장소. service role로만 접근한다 (app_users 등은 RLS 정책 없음) */
type UserRow = {
  id: string;
  email: string;
  username: string;
  password_hash: string;
  email_verified_at: string | null;
  is_demo: boolean;
  created_at: string;
  disabled_at: string | null;
};
type SessionRow = { token_hash: string; user_id: string; remember: boolean; created_at: string; expires_at: string };
type ConsentRow = { user_id: string; purpose: AccountConsent["purpose"]; version: string; agreed: boolean; decided_at: string };

const db = () => getSupabaseAdmin();
const iso = (v: string | null) => (v ? new Date(v).toISOString() : null);
function check(error: PostgrestError | null, what: string) {
  if (error) throw new Error(`[supabase] ${what}: ${error.code ?? ""} ${error.message}`);
}

const toUser = (r: UserRow): UserRecord => ({
  id: r.id,
  email: r.email,
  username: r.username,
  passwordHash: r.password_hash,
  emailVerifiedAt: iso(r.email_verified_at),
  isDemo: r.is_demo,
  createdAt: iso(r.created_at)!,
  disabledAt: iso(r.disabled_at),
});
const toSession = (r: SessionRow): SessionRecord => ({
  tokenHash: r.token_hash,
  userId: r.user_id,
  remember: r.remember,
  createdAt: iso(r.created_at)!,
  expiresAt: iso(r.expires_at)!,
});
const toConsent = (r: ConsentRow): AccountConsent => ({ userId: r.user_id, purpose: r.purpose, version: r.version, agreed: r.agreed, decidedAt: iso(r.decided_at)! });

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function userBy(col: "email" | "username" | "id", value: string): Promise<UserRecord | null> {
  if (col === "id" && !UUID_RE.test(value)) return null;
  const { data, error } = await db().from("app_users").select("*").eq(col, value).maybeSingle<UserRow>();
  check(error, `user by ${col}`);
  return data ? toUser(data) : null;
}

export const supabaseAuthStore: AuthStore = {
  kind: "supabase",

  findUserByEmail: (email) => userBy("email", email),
  findUserByUsername: (username) => userBy("username", username),
  getUser: (id) => userBy("id", id),

  async createAccount({ email, username, passwordHash, consents }) {
    const { data, error } = await db().rpc("if_create_account", {
      p_email: email,
      p_username: username,
      p_password_hash: passwordHash,
      p_consents: consents,
    });
    if (error?.code === "23505") {
      const text = `${error.message} ${error.details ?? ""}`;
      return { ok: false, conflict: text.includes("username") ? "username" : "email" };
    }
    check(error, "createAccount");
    const user = await userBy("id", data as string);
    if (!user) throw new Error("[supabase] createAccount: 생성한 계정을 찾지 못했어요.");
    return { ok: true, user };
  },

  async upsertDemoUser({ email, username, passwordHash }) {
    const [byName, byEmail] = await Promise.all([userBy("username", username), userBy("email", email)]);
    if (byName && !byName.isDemo) throw new DemoAccountConflictError("username");
    if (byEmail && !byEmail.isDemo) throw new DemoAccountConflictError("email");
    if (byName && byEmail && byName.id !== byEmail.id) throw new DemoAccountConflictError("email");
    const existing = byName ?? byEmail;
    if (existing) {
      const { data, error } = await db()
        .from("app_users")
        .update({ email, username, password_hash: passwordHash, disabled_at: null })
        .eq("id", existing.id)
        .eq("is_demo", true)
        .select("*")
        .single<UserRow>();
      check(error, "upsertDemoUser:update");
      return toUser(data!);
    }
    const { data, error } = await db().from("app_users").insert({ email, username, password_hash: passwordHash, is_demo: true }).select("*").single<UserRow>();
    check(error, "upsertDemoUser:insert");
    return toUser(data!);
  },

  async deleteUser(id) {
    if (!UUID_RE.test(id)) return;
    const { error } = await db().from("app_users").delete().eq("id", id);
    check(error, "deleteUser");
  },

  async createSession(s) {
    const { error } = await db().from("auth_sessions").insert({
      token_hash: s.tokenHash,
      user_id: s.userId,
      remember: s.remember,
      created_at: s.createdAt,
      expires_at: s.expiresAt,
    });
    check(error, "createSession");
    // 만료 세션 정리 (실패해도 무시)
    await db().from("auth_sessions").delete().lt("expires_at", new Date().toISOString());
  },
  async getSession(tokenHash) {
    const { data, error } = await db().from("auth_sessions").select("*").eq("token_hash", tokenHash).maybeSingle<SessionRow>();
    check(error, "getSession");
    return data ? toSession(data) : null;
  },
  async deleteSession(tokenHash) {
    const { error } = await db().from("auth_sessions").delete().eq("token_hash", tokenHash);
    check(error, "deleteSession");
  },
  async deleteUserSessions(userId) {
    if (!UUID_RE.test(userId)) return;
    const { error } = await db().from("auth_sessions").delete().eq("user_id", userId);
    check(error, "deleteUserSessions");
  },

  async getAttempts(key, windowSec) {
    const { data, error } = await db().from("auth_attempts").select("count, window_start").eq("key", key).maybeSingle<{ count: number; window_start: string }>();
    check(error, "getAttempts");
    if (!data || Date.parse(data.window_start) < Date.now() - windowSec * 1000) return 0;
    return data.count;
  },
  async addAttempt(key, windowSec) {
    const { data, error } = await db().rpc("if_add_attempt", { p_key: key, p_window_seconds: windowSec });
    check(error, "addAttempt");
    return data as number;
  },
  async clearAttempts(key) {
    const { error } = await db().from("auth_attempts").delete().eq("key", key);
    check(error, "clearAttempts");
  },

  async listAccountConsents(userId) {
    if (!UUID_RE.test(userId)) return [];
    const { data, error } = await db().from("account_consents").select("*").eq("user_id", userId);
    check(error, "listAccountConsents");
    return (data as ConsentRow[]).map(toConsent);
  },
  async setAccountConsent(userId, purpose, agreed, version) {
    const { data, error } = await db()
      .from("account_consents")
      .upsert({ user_id: userId, purpose, agreed, version, decided_at: new Date().toISOString() }, { onConflict: "user_id,purpose" })
      .select("*")
      .single<ConsentRow>();
    check(error, "setAccountConsent");
    return toConsent(data!);
  },
};
