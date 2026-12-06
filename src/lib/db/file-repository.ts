import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { Answer, InterviewSession } from "@/domain/interview";
import type { Experience, ExperienceInput } from "@/domain/experience";
import type { AccountConsent, SessionRecord, UserRecord } from "@/lib/auth/store/types";
import type { Notice } from "@/lib/notifications/store/types";
import type { NotificationPreferences, NotificationRecord } from "@/lib/notifications/types";
import type { Consent, ConsentPurpose, EvaluationRecord, Profile, Repository } from "./types";

/**
 * 개발용 파일 저장소 (.data/db.json). 단일 프로세스 기준 직렬화 쓰기.
 * 운영 환경에서는 사용하지 않는다 (lib/db/index.ts 참고).
 */
type Tables = {
  profiles: Profile[];
  experiences: Experience[];
  sessions: InterviewSession[];
  answers: Answer[];
  evaluations: EvaluationRecord[];
  consents: Consent[];
  // 계정 (lib/auth/store/file-store.ts)
  users: UserRecord[];
  authSessions: SessionRecord[];
  attempts: { key: string; count: number; windowStart: string }[];
  accountConsents: AccountConsent[];
  // 알림 (lib/notifications/store/file-store.ts)
  notifications: NotificationRecord[];
  notificationPreferences: (NotificationPreferences & { userId: string; updatedAt: string })[];
  notices: Notice[];
};

const empty = (): Tables => ({
  profiles: [],
  experiences: [],
  sessions: [],
  answers: [],
  evaluations: [],
  consents: [],
  users: [],
  authSessions: [],
  attempts: [],
  accountConsents: [],
  notifications: [],
  notificationPreferences: [],
  notices: [],
});

export type FileTables = Tables;

export function dataDir() {
  return path.resolve(process.env.IF_DATA_DIR ?? ".data");
}

let queue: Promise<unknown> = Promise.resolve();

async function load(): Promise<Tables> {
  try {
    const raw = await fs.readFile(path.join(dataDir(), "db.json"), "utf8");
    return { ...empty(), ...(JSON.parse(raw) as Partial<Tables>) };
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return empty();
    throw e;
  }
}

async function save(t: Tables) {
  await fs.mkdir(dataDir(), { recursive: true });
  const file = path.join(dataDir(), "db.json");
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(t), "utf8");
  await fs.rename(tmp, file);
}

/** 읽기-수정-쓰기를 직렬화 (계정 저장소·시드 스크립트도 같은 큐를 쓴다) */
export function tx<T>(fn: (t: Tables) => T | Promise<T>, write = true): Promise<T> {
  const run = queue.then(async () => {
    const t = await load();
    const out = await fn(t);
    if (write) await save(t);
    return out;
  });
  queue = run.catch(() => undefined);
  return run;
}
export const read = <T>(fn: (t: Tables) => T) => tx(fn, false);
const now = () => new Date().toISOString();

export const fileRepository: Repository = {
  kind: "file",

  getProfile: (userId) => read((t) => t.profiles.find((p) => p.userId === userId) ?? null),
  upsertProfile: (userId, patch) =>
    tx((t) => {
      let p = t.profiles.find((x) => x.userId === userId);
      if (!p) {
        p = { userId, displayName: null, targetAirlineId: null, updatedAt: now() };
        t.profiles.push(p);
      }
      if (patch.displayName !== undefined) p.displayName = patch.displayName;
      if (patch.targetAirlineId !== undefined) p.targetAirlineId = patch.targetAirlineId;
      p.updatedAt = now();
      return { ...p };
    }),

  listExperiences: (userId) =>
    read((t) => t.experiences.filter((e) => e.userId === userId).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))),
  getExperience: (userId, id) => read((t) => t.experiences.find((e) => e.userId === userId && e.id === id) ?? null),
  createExperience: (userId, input: ExperienceInput) =>
    tx((t) => {
      const e: Experience = { id: randomUUID(), userId, ...input, createdAt: now(), updatedAt: now() };
      t.experiences.push(e);
      return e;
    }),
  updateExperience: (userId, id, input) =>
    tx((t) => {
      const e = t.experiences.find((x) => x.userId === userId && x.id === id);
      if (!e) return null;
      Object.assign(e, input, { updatedAt: now() });
      return { ...e };
    }),
  deleteExperience: (userId, id) =>
    tx((t) => {
      const before = t.experiences.length;
      t.experiences = t.experiences.filter((x) => !(x.userId === userId && x.id === id));
      return t.experiences.length < before;
    }),

  createSession: (s) =>
    tx((t) => {
      t.sessions.push(s);
      return s;
    }),
  getSession: (userId, id) => read((t) => t.sessions.find((s) => s.userId === userId && s.id === id) ?? null),
  listSessions: (userId) =>
    read((t) => t.sessions.filter((s) => s.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
  updateSession: (userId, id, patch) =>
    tx((t) => {
      const s = t.sessions.find((x) => x.userId === userId && x.id === id);
      if (!s) return null;
      Object.assign(s, patch);
      return { ...s };
    }),

  listAnswers: (userId, filter) =>
    read((t) =>
      t.answers
        .filter((a) => a.userId === userId && (!filter?.sessionId || a.sessionId === filter.sessionId))
        .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt)),
    ),
  getAnswer: (userId, id) => read((t) => t.answers.find((a) => a.userId === userId && a.id === id) ?? null),
  findAnswerByIdempotencyKey: (userId, key) =>
    read((t) => t.answers.find((a) => a.userId === userId && a.idempotencyKey === key) ?? null),
  createAnswer: (a) =>
    tx((t) => {
      // 동일 idempotency key는 기존 행 반환
      const dup = t.answers.find((x) => x.userId === a.userId && x.idempotencyKey === a.idempotencyKey);
      if (dup) return dup;
      t.answers.push(a);
      return a;
    }),
  updateAnswer: (userId, id, patch) =>
    tx((t) => {
      const a = t.answers.find((x) => x.userId === userId && x.id === id);
      if (!a) return null;
      const { id: _i, userId: _u, sessionId: _s, ...safe } = patch;
      void _i;
      void _u;
      void _s;
      Object.assign(a, safe);
      return { ...a };
    }),

  saveEvaluation: (r: EvaluationRecord) =>
    tx((t) => {
      t.evaluations.push(r);
      return r;
    }),
  listEvaluations: (userId) => read((t) => t.evaluations.filter((e) => e.userId === userId)),

  listConsents: (userId) => read((t) => t.consents.filter((c) => c.userId === userId)),
  setConsent: (userId, purpose: ConsentPurpose, granted, version) =>
    tx((t) => {
      let c = t.consents.find((x) => x.userId === userId && x.purpose === purpose);
      if (!c) {
        c = { userId, purpose, version, grantedAt: now(), revokedAt: granted ? null : now() };
        t.consents.push(c);
      } else if (granted) {
        Object.assign(c, { version, grantedAt: now(), revokedAt: null });
      } else {
        c.revokedAt = now();
      }
      return { ...c };
    }),

  deleteAllUserData: (userId) =>
    tx((t) => {
      t.profiles = t.profiles.filter((x) => x.userId !== userId);
      t.experiences = t.experiences.filter((x) => x.userId !== userId);
      t.sessions = t.sessions.filter((x) => x.userId !== userId);
      t.answers = t.answers.filter((x) => x.userId !== userId);
      t.evaluations = t.evaluations.filter((x) => x.userId !== userId);
      t.consents = t.consents.filter((x) => x.userId !== userId);
    }),
};
