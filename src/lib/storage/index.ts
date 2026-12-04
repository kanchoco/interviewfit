import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { dataDir } from "@/lib/db/file-repository";

/**
 * 비공개 음성 저장소 (개발: .data/audio). public 경로에 두지 않는다.
 * 재생은 소유권 확인 + 단기 서명 URL(/api/answers/[id]/audio?exp&sig)로만 허용.
 */
const secret = process.env.AUDIO_SIGNING_SECRET ?? randomBytes(32).toString("hex");

const extFor = (mime: string) =>
  mime.includes("webm") ? "webm" : mime.includes("ogg") ? "ogg" : mime.includes("mp4") || mime.includes("m4a") || mime.includes("aac") ? "m4a" : mime.includes("wav") ? "wav" : "bin";

function safeSegment(s: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(s)) throw new Error("invalid storage key");
  return s;
}

export async function saveAudio(userId: string, answerId: string, data: Buffer, mime: string): Promise<string> {
  const dir = path.join(dataDir(), "audio", safeSegment(userId));
  await fs.mkdir(dir, { recursive: true });
  const key = `${safeSegment(userId)}/${safeSegment(answerId)}.${extFor(mime)}`;
  await fs.writeFile(path.join(dataDir(), "audio", key), data);
  return key;
}

export async function readAudio(key: string): Promise<Buffer> {
  const [u, f] = key.split("/");
  safeSegment(u);
  if (!/^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(f)) throw new Error("invalid storage key");
  return fs.readFile(path.join(dataDir(), "audio", u, f));
}

export async function deleteUserAudio(userId: string) {
  await fs.rm(path.join(dataDir(), "audio", safeSegment(userId)), { recursive: true, force: true });
}

const sign = (answerId: string, userId: string, exp: number) =>
  createHmac("sha256", secret).update(`${answerId}.${userId}.${exp}`).digest("hex");

export function signedAudioUrl(answerId: string, userId: string, ttlSec = 300): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSec;
  return `/api/answers/${answerId}/audio?exp=${exp}&sig=${sign(answerId, userId, exp)}`;
}

export function verifyAudioSignature(answerId: string, userId: string, exp: string | null, sig: string | null): boolean {
  if (!exp || !sig || !/^\d+$/.test(exp) || !/^[a-f0-9]{64}$/.test(sig)) return false;
  if (Number(exp) < Date.now() / 1000) return false;
  const expected = Buffer.from(sign(answerId, userId, Number(exp)), "hex");
  return timingSafeEqual(expected, Buffer.from(sig, "hex"));
}
