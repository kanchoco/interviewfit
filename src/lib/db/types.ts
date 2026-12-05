import type { Answer, InterviewSession } from "@/domain/interview";
import type { EvaluationResult } from "@/domain/evaluation";
import type { Experience, ExperienceInput } from "@/domain/experience";

export type Profile = {
  userId: string;
  displayName: string | null;
  targetAirlineId: string | null;
  updatedAt: string;
};

export type EvaluationRecord = {
  id: string;
  answerId: string;
  userId: string;
  rubricVersion: string;
  modelVersion: string;
  result: EvaluationResult;
  createdAt: string;
};

export const consentPurposes = ["voice_processing", "expert_review", "dataset_reuse", "sample_publication"] as const;
export type ConsentPurpose = (typeof consentPurposes)[number];

export type Consent = {
  userId: string;
  purpose: ConsentPurpose;
  version: string;
  grantedAt: string;
  revokedAt: string | null;
};

/**
 * 저장소 인터페이스. 모든 메서드는 userId로 소유권을 제한한다.
 * 운영 DB(Postgres + RLS, db/migrations 참고)로 교체할 때 이 인터페이스만 구현하면 된다.
 */
export interface Repository {
  readonly kind: "file" | "demo" | "supabase";

  getProfile(userId: string): Promise<Profile | null>;
  upsertProfile(userId: string, patch: Partial<Pick<Profile, "displayName" | "targetAirlineId">>): Promise<Profile>;

  listExperiences(userId: string): Promise<Experience[]>;
  getExperience(userId: string, id: string): Promise<Experience | null>;
  createExperience(userId: string, input: ExperienceInput): Promise<Experience>;
  updateExperience(userId: string, id: string, input: ExperienceInput): Promise<Experience | null>;
  deleteExperience(userId: string, id: string): Promise<boolean>;

  createSession(session: InterviewSession): Promise<InterviewSession>;
  getSession(userId: string, id: string): Promise<InterviewSession | null>;
  listSessions(userId: string): Promise<InterviewSession[]>;
  updateSession(userId: string, id: string, patch: Partial<Pick<InterviewSession, "status" | "completedAt" | "questions">>): Promise<InterviewSession | null>;

  listAnswers(userId: string, filter?: { sessionId?: string }): Promise<Answer[]>;
  getAnswer(userId: string, id: string): Promise<Answer | null>;
  findAnswerByIdempotencyKey(userId: string, key: string): Promise<Answer | null>;
  createAnswer(answer: Answer): Promise<Answer>;
  updateAnswer(userId: string, id: string, patch: Partial<Answer>): Promise<Answer | null>;

  saveEvaluation(record: EvaluationRecord): Promise<EvaluationRecord>;
  listEvaluations(userId: string): Promise<EvaluationRecord[]>;

  listConsents(userId: string): Promise<Consent[]>;
  setConsent(userId: string, purpose: ConsentPurpose, granted: boolean, version: string): Promise<Consent>;

  deleteAllUserData(userId: string): Promise<void>;
}

export class DemoReadOnlyError extends Error {
  constructor() {
    super("데모 모드에서는 저장할 수 없어요.");
  }
}
