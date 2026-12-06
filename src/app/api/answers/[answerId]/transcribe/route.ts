import { NextResponse } from "next/server";
import { apiError, isResponse, rateLimit, requireViewer } from "@/lib/api";
import { NotConfiguredError, transcribeAudio } from "@/lib/ai";
import { readAudio } from "@/lib/storage";

type Ctx = { params: Promise<{ answerId: string }> };

/** 제출된 음성 답변 전사. 전사 서비스가 없으면 상태를 '미연동'으로 기록하고 503 */
/** 음성 전사·AI 평가는 외부 API 응답을 기다리므로 서버리스 실행 시간을 넉넉히 (Vercel Hobby 최대 60초) */
export const maxDuration = 60;

export async function POST(_req: Request, { params }: Ctx) {
  const v = await requireViewer({ write: true });
  if (isResponse(v)) return v;
  if (!rateLimit(`stt:${v.dataUserId}`, 20, 60_000)) return apiError("RATE_LIMITED", "잠시 후 다시 시도해 주세요.", 429);
  const { answerId } = await params;
  const answer = await v.repo.getAnswer(v.dataUserId, answerId);
  if (!answer) return apiError("NOT_FOUND", "답변을 찾을 수 없어요.", 404);
  if (answer.mode !== "voice" || !answer.audioKey) return apiError("NOT_VOICE", "음성 답변이 아니에요.", 400);
  if (answer.transcript) return NextResponse.json({ answer });

  await v.repo.updateAnswer(v.dataUserId, answerId, { status: "transcribing", error: null });
  try {
    const audio = await readAudio(answer.audioKey);
    const t = await transcribeAudio(audio, answer.audioMime ?? "audio/webm", answer.audioKey.split("/")[1]);
    if (!t.text) throw new Error("전사 결과가 비어 있어요. 다시 녹음해 주세요.");
    // 전사 API가 길이를 돌려주면(whisper-1) 한 번 더 상한 보정. gpt-transcribe는 길이를 주지 않아 업로드 시 검증값 유지
    const verified = t.durationSec ? Math.min(answer.activeMs ?? Infinity, Math.round(t.durationSec * 1000) + 300) : answer.activeMs;
    const updated = await v.repo.updateAnswer(v.dataUserId, answerId, {
      transcript: t.text,
      transcriptSource: "stt",
      segments: t.segments,
      activeMs: verified,
      durationSource: t.durationSec ? "transcription" : answer.durationSource,
      status: "evaluating",
    });
    return NextResponse.json({ answer: updated });
  } catch (e) {
    if (e instanceof NotConfiguredError) {
      await v.repo.updateAnswer(v.dataUserId, answerId, { status: "transcription_unavailable", error: e.message });
      return apiError("TRANSCRIPTION_NOT_CONFIGURED", "음성 전사 서비스가 아직 연결되지 않았어요. 녹음은 저장되었어요.", 503);
    }
    await v.repo.updateAnswer(v.dataUserId, answerId, { status: "transcription_failed", error: "전사에 실패했어요." });
    return apiError("TRANSCRIPTION_FAILED", "전사에 실패했어요. 다시 시도해 주세요.", 502);
  }
}
