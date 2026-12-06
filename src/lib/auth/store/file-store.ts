import { randomUUID } from "crypto";
import { read, tx } from "@/lib/db/file-repository";
import { DemoAccountConflictError, type AuthStore, type UserRecord } from "./types";

/** 개발용 파일 저장소 (.data/db.json). 운영에서는 쓰지 않는다 */
const now = () => new Date().toISOString();
const copy = <T extends object>(v: T | undefined | null): T | null => (v ? { ...v } : null);

export const fileAuthStore: AuthStore = {
  kind: "file",

  findUserByEmail: (email) => read((t) => copy(t.users.find((u) => u.email === email))),
  findUserByUsername: (username) => read((t) => copy(t.users.find((u) => u.username === username))),
  getUser: (id) => read((t) => copy(t.users.find((u) => u.id === id))),

  createAccount: ({ email, username, passwordHash, consents }) =>
    tx((t) => {
      if (t.users.some((u) => u.email === email)) return { ok: false as const, conflict: "email" as const };
      if (t.users.some((u) => u.username === username)) return { ok: false as const, conflict: "username" as const };
      const user: UserRecord = { id: randomUUID(), email, username, passwordHash, emailVerifiedAt: null, isDemo: false, createdAt: now(), disabledAt: null };
      t.users.push(user);
      for (const c of consents) t.accountConsents.push({ ...c, userId: user.id, decidedAt: now() });
      return { ok: true as const, user: { ...user } };
    }),

  upsertDemoUser: ({ email, username, passwordHash }) =>
    tx((t) => {
      const byName = t.users.find((u) => u.username === username);
      const byEmail = t.users.find((u) => u.email === email);
      if (byName && !byName.isDemo) throw new DemoAccountConflictError("username");
      if (byEmail && !byEmail.isDemo) throw new DemoAccountConflictError("email");
      if (byName && byEmail && byName.id !== byEmail.id) throw new DemoAccountConflictError("email");
      const existing = byName ?? byEmail;
      if (existing) {
        Object.assign(existing, { email, username, passwordHash, disabledAt: null });
        return { ...existing };
      }
      const user: UserRecord = { id: randomUUID(), email, username, passwordHash, emailVerifiedAt: null, isDemo: true, createdAt: now(), disabledAt: null };
      t.users.push(user);
      return { ...user };
    }),

  deleteUser: (id) =>
    tx((t) => {
      t.users = t.users.filter((u) => u.id !== id);
      t.authSessions = t.authSessions.filter((s) => s.userId !== id);
      t.accountConsents = t.accountConsents.filter((c) => c.userId !== id);
      t.notifications = t.notifications.filter((n) => n.userId !== id);
      t.notificationPreferences = t.notificationPreferences.filter((p) => p.userId !== id);
    }),

  createSession: (s) =>
    tx((t) => {
      // 만료된 세션 정리
      const n = Date.now();
      t.authSessions = t.authSessions.filter((x) => Date.parse(x.expiresAt) > n);
      t.authSessions.push(s);
    }),
  getSession: (tokenHash) => read((t) => copy(t.authSessions.find((s) => s.tokenHash === tokenHash))),
  deleteSession: (tokenHash) =>
    tx((t) => {
      t.authSessions = t.authSessions.filter((s) => s.tokenHash !== tokenHash);
    }),
  deleteUserSessions: (userId) =>
    tx((t) => {
      t.authSessions = t.authSessions.filter((s) => s.userId !== userId);
    }),

  getAttempts: (key, windowSec) =>
    read((t) => {
      const a = t.attempts.find((x) => x.key === key);
      if (!a || Date.parse(a.windowStart) < Date.now() - windowSec * 1000) return 0;
      return a.count;
    }),
  addAttempt: (key, windowSec) =>
    tx((t) => {
      let a = t.attempts.find((x) => x.key === key);
      if (!a) {
        a = { key, count: 0, windowStart: now() };
        t.attempts.push(a);
      }
      if (Date.parse(a.windowStart) < Date.now() - windowSec * 1000) Object.assign(a, { count: 0, windowStart: now() });
      a.count++;
      return a.count;
    }),
  clearAttempts: (key) =>
    tx((t) => {
      t.attempts = t.attempts.filter((x) => x.key !== key);
    }),

  listAccountConsents: (userId) => read((t) => t.accountConsents.filter((c) => c.userId === userId).map((c) => ({ ...c }))),
  setAccountConsent: (userId, purpose, agreed, version) =>
    tx((t) => {
      let c = t.accountConsents.find((x) => x.userId === userId && x.purpose === purpose);
      if (!c) {
        c = { userId, purpose, version, agreed, decidedAt: now() };
        t.accountConsents.push(c);
      } else Object.assign(c, { agreed, version, decidedAt: now() });
      return { ...c };
    }),
};
