import { NextResponse } from "next/server";
import { notifySessionFeedback } from "@/lib/notifications/service";
import { apiError, isResponse, readJson, requireViewer } from "@/lib/api";

type Ctx = { params: Promise<{ sessionId: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const v = await requireViewer();
  if (isResponse(v)) return v;
  const { sessionId } = await params;
  const session = await v.repo.getSession(v.dataUserId, sessionId);
  if (!session) return apiError("NOT_FOUND", "면접 기록을 찾을 수 없어요.", 404);
  const answers = await v.repo.listAnswers(v.dataUserId, { sessionId });
  return NextResponse.json({ session, answers });
}

/** 세션 완료/취소 */
export async function PATCH(req: Request, { params }: Ctx) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  const { sessionId } = await params;
  const body = (await readJson(req).catch(() => null)) as { status?: unknown } | null;
  if (body?.status !== "completed" && body?.status !== "cancelled") return apiError("BAD_REQUEST", "상태 값이 올바르지 않아요.", 400);
  const session = await v.repo.getSession(v.dataUserId, sessionId);
  if (!session) return apiError("NOT_FOUND", "면접 기록을 찾을 수 없어요.", 404);
  if (body.status === "completed") {
    const answers = await v.repo.listAnswers(v.dataUserId, { sessionId });
    if (answers.length === 0) return apiError("NO_ANSWERS", "제출한 답변이 없어 완료할 수 없어요.", 409);
  }
  const updated = await v.repo.updateSession(v.dataUserId, sessionId, { status: body.status, completedAt: new Date().toISOString() });
  // 평가가 이미 모두 저장된 상태에서 면접을 끝낸 경우 여기서 피드백 알림 생성 (평가가 남아 있으면 평가 저장 후 생성)
  if (body.status === "completed") await notifySessionFeedback(v.repo, v.dataUserId, sessionId);
  return NextResponse.json({ session: updated });
}
