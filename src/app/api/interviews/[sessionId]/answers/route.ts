import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { interviewPolicy } from "@/config/interview-policy";
import { resolveQuestionInSession } from "@/content/questions";
import type { Answer } from "@/domain/interview";
import { apiError, isResponse, rateLimit, requireViewer } from "@/lib/api";
import { hasConsent } from "@/lib/consent";
import { audioDurationSec, verifiedActiveMs } from "@/lib/audio-duration";
import { saveAudio } from "@/lib/storage";

type Ctx = { params: Promise<{ sessionId: string }> };

const MIN_ACTIVE_MS = 1000;

/**
 * 답변 제출 (multipart/form-data)
 * fields: questionId, mode(voice|text), idempotencyKey, activeMs(voice), parentAnswerId?, text(text), audio(File, voice)
 * - 같은 idempotencyKey는 기존 답변을 그대로 반환 (중복 저장 방지)
 * - 제출 이후 재답변은 parentAnswerId를 가진 새 answer row
 * - activeMs는 클라이언트 값을 신뢰하지 않고, 업로드 파일에서 읽은 실제 길이와 안전 상한(120초)으로 제한
 */
export async function POST(req: Request, { params }: Ctx) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  if (!rateLimit(`answer:${v.dataUserId}`, 30, 60_000)) return apiError("RATE_LIMITED", "잠시 후 다시 시도해 주세요.", 429);

  const { sessionId } = await params;
  const session = await v.repo.getSession(v.dataUserId, sessionId);
  if (!session) return apiError("NOT_FOUND", "면접 기록을 찾을 수 없어요.", 404);
  if (session.status === "cancelled") return apiError("SESSION_CLOSED", "취소된 면접이에요.", 409);

  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > interviewPolicy.audioMaxBytes + 64_000) return apiError("TOO_LARGE", "파일이 너무 커요.", 413);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return apiError("BAD_REQUEST", "요청 형식이 올바르지 않아요.", 400);
  }
  const str = (k: string) => {
    const x = form.get(k);
    return typeof x === "string" ? x : null;
  };

  const idempotencyKey = str("idempotencyKey");
  if (!idempotencyKey || !/^[A-Za-z0-9_-]{8,80}$/.test(idempotencyKey)) return apiError("BAD_REQUEST", "요청 키가 올바르지 않아요.", 400);
  const existing = await v.repo.findAnswerByIdempotencyKey(v.dataUserId, idempotencyKey);
  if (existing) return NextResponse.json({ answer: existing, duplicate: true });

  // 질문 검증: 세션의 기본 문항 또는 그 꼬리질문만 허용
  const questionId = str("questionId") ?? "";
  const q = resolveQuestionInSession(session, questionId);
  const sessionBaseIds = session.questions.filter((x) => !x.parentQuestionId).map((x) => x.questionId);
  const allowed = q && (q.isFollowUp ? !!q.parentId && sessionBaseIds.includes(q.parentId) : sessionBaseIds.includes(questionId));
  if (!q || !allowed) return apiError("INVALID_QUESTION", "이 면접의 질문이 아니에요.", 400);

  const prior = (await v.repo.listAnswers(v.dataUserId, { sessionId })).filter((a) => a.questionId === questionId);
  const parentAnswerId = str("parentAnswerId");
  if (parentAnswerId && !prior.some((a) => a.id === parentAnswerId))
    return apiError("INVALID_PARENT", "재답변할 이전 답변을 찾을 수 없어요.", 400);
  if (!parentAnswerId && prior.length > 0)
    return apiError("ALREADY_ANSWERED", "이미 답변한 질문이에요. 재답변으로 제출해 주세요.", 409);

  const mode = str("mode") === "text" ? "text" : "voice";
  const answerId = randomUUID();
  const base = {
    id: answerId,
    sessionId,
    userId: v.dataUserId,
    questionId,
    attempt: Math.max(0, ...prior.map((a) => a.attempt)) + 1,
    parentAnswerId: parentAnswerId ?? null,
    mode,
    submittedAt: new Date().toISOString(),
    segments: null,
    error: null,
    idempotencyKey,
  } as const;

  let answer: Answer;
  if (mode === "text") {
    const text = (str("text") ?? "").trim();
    if (text.length < 5) return apiError("TOO_SHORT", "답변을 조금 더 입력해 주세요.", 400);
    if (text.length > interviewPolicy.textAnswerMaxChars) return apiError("TOO_LONG", "답변이 너무 길어요.", 400);
    answer = { ...base, activeMs: null, durationSource: null, audioKey: null, audioMime: null, transcript: text, transcriptSource: "text", status: "uploaded" };
  } else {
    if (!hasConsent(await v.repo.listConsents(v.dataUserId), "voice_processing"))
      return apiError("CONSENT_REQUIRED", "음성 녹음 보관·처리에 동의해 주세요.", 400);
    const file = form.get("audio");
    if (!(file instanceof File) || file.size === 0) return apiError("NO_AUDIO", "녹음 파일이 없어요.", 400);
    if (file.size > interviewPolicy.audioMaxBytes) return apiError("TOO_LARGE", "녹음 파일이 너무 커요.", 413);
    const mime = (file.type || "").split(";")[0].toLowerCase();
    if (!interviewPolicy.allowedAudioMimePrefixes.some((p) => mime.startsWith(p))) return apiError("BAD_MIME", "지원하지 않는 음성 형식이에요.", 415);
    const rawMs = Number(str("activeMs"));
    if (!Number.isFinite(rawMs) || rawMs < MIN_ACTIVE_MS) return apiError("TOO_SHORT", "녹음이 너무 짧아요.", 400);
    const buf = Buffer.from(await file.arrayBuffer());
    // 서버 검증: 파일에서 읽은 실제 길이로 클라이언트 값을 제한
    const verified = verifiedActiveMs(rawMs, await audioDurationSec(buf, mime), interviewPolicy.hardCapSec * 1000);
    if (verified.ms < MIN_ACTIVE_MS) return apiError("TOO_SHORT", "녹음이 너무 짧아요.", 400);
    const audioKey = await saveAudio(v.dataUserId, answerId, buf, mime);
    answer = { ...base, activeMs: verified.ms, durationSource: verified.source, audioKey, audioMime: mime, transcript: null, transcriptSource: null, status: "uploaded" };
  }

  // 꼬리질문은 처음 답할 때 세션 문항에 기록 (기본 문항당 최대 1개)
  if (q.isFollowUp && !session.questions.some((x) => x.questionId === questionId)) {
    const already = session.questions.filter((x) => x.parentQuestionId === q.parentId).length;
    if (already >= interviewPolicy.maxFollowUpsPerQuestion) return apiError("FOLLOWUP_LIMIT", "꼬리질문은 문항당 1개까지예요.", 409);
    await v.repo.updateSession(v.dataUserId, sessionId, { questions: [...session.questions, { questionId, parentQuestionId: q.parentId }] });
  }

  const saved = await v.repo.createAnswer(answer);
  if (session.status === "created") await v.repo.updateSession(v.dataUserId, sessionId, { status: "in_progress" });
  return NextResponse.json({ answer: saved }, { status: 201 });
}
