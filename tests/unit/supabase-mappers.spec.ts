import { expect, test } from "@playwright/test";
import { answerPatch, fromAnswer, fromSession, toAnswer, toSession, toExperience, iso } from "@/lib/db/supabase-mappers";
import type { Answer, InterviewSession } from "@/domain/interview";
import { verifiedActiveMs } from "@/domain/metrics";

const answer: Answer = {
  id: "11111111-1111-4111-8111-111111111111",
  sessionId: "22222222-2222-4222-8222-222222222222",
  userId: "00000000-0000-4000-8000-000000000001",
  questionId: "b-intro-1",
  attempt: 2,
  parentAnswerId: "33333333-3333-4333-8333-333333333333",
  mode: "voice",
  activeMs: 52_000,
  durationSource: "audio_metadata",
  submittedAt: "2026-12-05T10:00:00.000Z",
  audioKey: "00000000-0000-4000-8000-000000000001/11111111-1111-4111-8111-111111111111.webm",
  audioMime: "audio/webm",
  transcript: "안녕하십니까",
  transcriptSource: "stt",
  segments: null,
  status: "answered",
  error: null,
  idempotencyKey: "abc12345",
  isSample: false,
};

test.describe("Supabase 행 변환", () => {
  test("답변 왕복 변환이 손실 없이 같다", () => {
    expect(toAnswer(fromAnswer(answer))).toEqual(answer);
    expect(fromAnswer(answer)).toMatchObject({ session_id: answer.sessionId, parent_answer_id: answer.parentAnswerId, active_ms: 52_000, idempotency_key: "abc12345" });
  });
  test("부분 수정은 소유자·세션·ID를 바꾸지 않는다", () => {
    const p = answerPatch({ status: "evaluating", transcript: "x", id: "evil", userId: "evil", sessionId: "evil" } as Partial<Answer>);
    expect(p).toEqual({ status: "evaluating", transcript: "x" });
  });
  test("세션 왕복 변환, questions jsonb 보존", () => {
    const s: InterviewSession = {
      id: answer.sessionId,
      userId: answer.userId,
      airlineId: "tw",
      type: "basic",
      mode: "practice",
      inputMode: "text",
      experienceIds: ["e1"],
      questions: [
        { questionId: "b-intro-1", parentQuestionId: null },
        { questionId: "b-intro-1-f", parentQuestionId: "b-intro-1" },
      ],
      status: "in_progress",
      createdAt: "2026-12-05T09:00:00.000Z",
      completedAt: null,
      isSample: false,
    };
    expect(toSession(fromSession(s))).toEqual(s);
  });
  test("timestamptz(+00:00)를 ISO Z로 통일, null 배열 보정", () => {
    expect(iso("2026-12-05 10:00:00+00")).toBe("2026-12-05T10:00:00.000Z");
    expect(iso("2026-12-05T19:00:00+09:00")).toBe("2026-12-05T10:00:00.000Z");
    const e = toExperience({ id: "x", user_id: "u", title: "t", tags: null, situation: "", task: "", action: "", result: "", lesson: "", created_at: "2026-12-05T10:00:00+00:00", updated_at: "2026-12-05T10:00:00+00:00" });
    expect(e.tags).toEqual([]);
    expect(e.createdAt).toBe("2026-12-05T10:00:00.000Z");
  });
});

test.describe("업로드 음성 길이 검증", () => {
  test("클라이언트 값이 파일보다 길면 파일 길이(+0.3초)로 제한", () => {
    expect(verifiedActiveMs(90_000, 50.2, 120_000)).toEqual({ ms: 50_500, source: "audio_metadata" });
    expect(verifiedActiveMs(48_000, 50, 120_000)).toEqual({ ms: 48_000, source: "audio_metadata" });
  });
  test("파일 길이를 못 읽으면 안전 상한으로만 제한", () => {
    expect(verifiedActiveMs(500_000, null, 120_000)).toEqual({ ms: 120_000, source: "client_clamped" });
  });
});
