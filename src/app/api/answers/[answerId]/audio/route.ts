import { apiError, isResponse, requireViewer } from "@/lib/api";
import { readAudio, verifyAudioSignature } from "@/lib/storage";

type Ctx = { params: Promise<{ answerId: string }> };

/** 본인 음성만, 단기 서명 URL로 재생 */
export async function GET(req: Request, { params }: Ctx) {
  const v = await requireViewer();
  if (isResponse(v)) return v;
  const { answerId } = await params;
  const url = new URL(req.url);
  if (!verifyAudioSignature(answerId, v.dataUserId, url.searchParams.get("exp"), url.searchParams.get("sig")))
    return apiError("FORBIDDEN", "재생 링크가 만료되었어요.", 403);
  const answer = await v.repo.getAnswer(v.dataUserId, answerId);
  if (!answer?.audioKey) return apiError("NOT_FOUND", "음성을 찾을 수 없어요.", 404);
  const data = await readAudio(answer.audioKey);
  return new Response(new Uint8Array(data), {
    headers: { "Content-Type": answer.audioMime ?? "application/octet-stream", "Cache-Control": "private, no-store" },
  });
}
