import { NextResponse } from "next/server";
import { apiError, isResponse, rateLimit, requireViewer } from "@/lib/api";
import { runEvaluation } from "@/lib/evaluation-service";
import { notifySessionFeedback } from "@/lib/notifications/service";

type Ctx = { params: Promise<{ answerId: string }> };

/** 답변 평가 (제출·전사 이후 비동기 단계). 평가 결과는 서버에서만 생성하며 클라이언트 점수는 받지 않는다 */
/** 음성 전사·AI 평가는 외부 API 응답을 기다리므로 서버리스 실행 시간을 넉넉히 (Vercel Hobby 최대 60초) */
export const maxDuration = 60;

export async function POST(_req: Request, { params }: Ctx) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  if (!rateLimit(`eval:${v.dataUserId}`, 20, 60_000)) return apiError("RATE_LIMITED", "잠시 후 다시 시도해 주세요.", 429);
  const { answerId } = await params;
  const answer = await v.repo.getAnswer(v.dataUserId, answerId);
  if (!answer) return apiError("NOT_FOUND", "답변을 찾을 수 없어요.", 404);
  if (!answer.transcript) return apiError("NO_TRANSCRIPT", "전사된 답변이 없어 평가할 수 없어요.", 409);

  await v.repo.updateAnswer(v.dataUserId, answerId, { status: "evaluating", error: null });
  try {
    const record = await runEvaluation(v.repo, v.dataUserId, answer);
    const updated = await v.repo.updateAnswer(v.dataUserId, answerId, { status: "answered" });
    // 세션의 모든 답변 평가가 저장되었으면 피드백 완료 알림 (아니면 아무것도 만들지 않음)
    await notifySessionFeedback(v.repo, v.dataUserId, answer.sessionId);
    return NextResponse.json({ answer: updated, evaluation: record });
  } catch {
    await v.repo.updateAnswer(v.dataUserId, answerId, { status: "evaluation_failed", error: "평가에 실패했어요." });
    return apiError("EVALUATION_FAILED", "평가에 실패했어요. 다시 시도해 주세요.", 502);
  }
}
