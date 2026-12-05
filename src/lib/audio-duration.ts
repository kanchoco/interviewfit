import "server-only";
import { parseBuffer } from "music-metadata";

/**
 * 업로드된 음성 파일의 실제 길이(초). Chrome MediaRecorder WebM은 헤더에 길이가 없어
 * duration 옵션으로 스트림을 끝까지 읽어 계산한다. 읽지 못하면 null.
 */
export async function audioDurationSec(data: Buffer, mime: string): Promise<number | null> {
  try {
    const meta = await parseBuffer(new Uint8Array(data), { mimeType: mime, size: data.length }, { duration: true, skipCovers: true });
    const d = meta.format.duration;
    return typeof d === "number" && Number.isFinite(d) && d > 0 ? d : null;
  } catch {
    return null;
  }
}

export { verifiedActiveMs } from "@/domain/metrics";
