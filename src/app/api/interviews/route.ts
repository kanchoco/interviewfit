import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { isValidAirlineId } from "@/config/airlines";
import { interviewPolicy, isInterviewType } from "@/config/interview-policy";
import { pickQuestions, resolveQuestion } from "@/content/questions";
import type { InterviewSession } from "@/domain/interview";
import { apiError, isResponse, rateLimit, readJson, requireViewer } from "@/lib/api";
import { CONSENT_VERSION, hasConsent } from "@/lib/consent";

export async function GET() {
  const v = await requireViewer();
  if (isResponse(v)) return v;
  return NextResponse.json({ sessions: await v.repo.listSessions(v.dataUserId) });
}

/**
 * 모의면접 세션 생성.
 * body: { airlineId, type, inputMode, experienceIds?, voiceConsent?, mode?: "mock"|"practice", questionIds? }
 */
export async function POST(req: Request) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  if (!rateLimit(`session:${v.dataUserId}`, 20, 60_000)) return apiError("RATE_LIMITED", "잠시 후 다시 시도해 주세요.", 429);

  const body = (await readJson(req).catch(() => null)) as Record<string, unknown> | null;
  if (!body) return apiError("BAD_REQUEST", "요청 형식이 올바르지 않아요.", 400);

  const { airlineId, type } = body;
  if (!isValidAirlineId(airlineId)) return apiError("INVALID_AIRLINE", "항공사를 선택해 주세요.", 400);
  if (!isInterviewType(type)) return apiError("INVALID_TYPE", "면접 유형을 선택해 주세요.", 400);
  const inputMode = body.inputMode === "text" ? "text" : "voice";
  const mode = body.mode === "practice" ? "practice" : "mock";

  // 경험 카드는 본인 소유만
  const requested = Array.isArray(body.experienceIds) ? body.experienceIds.filter((x): x is string => typeof x === "string").slice(0, 5) : [];
  const owned = new Set((await v.repo.listExperiences(v.dataUserId)).map((e) => e.id));
  const experienceIds = requested.filter((id) => owned.has(id));

  // 음성 답변은 녹음 보관·처리 동의 필요
  if (inputMode === "voice") {
    const consents = await v.repo.listConsents(v.dataUserId);
    if (!hasConsent(consents, "voice_processing")) {
      if (body.voiceConsent !== true) return apiError("CONSENT_REQUIRED", "음성 녹음 보관·처리에 동의해 주세요.", 400);
      await v.repo.setConsent(v.dataUserId, "voice_processing", true, CONSENT_VERSION);
    }
  }

  let questionIds: string[];
  if (mode === "practice" && Array.isArray(body.questionIds)) {
    questionIds = body.questionIds
      .filter((x): x is string => typeof x === "string")
      .filter((id) => resolveQuestion(id) && !resolveQuestion(id)!.isFollowUp)
      .slice(0, interviewPolicy.defaultQuestionCount);
    if (!questionIds.length) return apiError("INVALID_QUESTION", "연습할 질문을 찾을 수 없어요.", 400);
  } else {
    questionIds = pickQuestions(airlineId, type, interviewPolicy.defaultQuestionCount).map((q) => q.id);
  }

  const session: InterviewSession = {
    id: randomUUID(),
    userId: v.dataUserId,
    airlineId,
    type,
    mode,
    inputMode,
    experienceIds,
    questions: questionIds.map((questionId) => ({ questionId, parentQuestionId: null })),
    status: "created",
    createdAt: new Date().toISOString(),
    completedAt: null,
  };
  await v.repo.createSession(session);
  return NextResponse.json({ session }, { status: 201 });
}
