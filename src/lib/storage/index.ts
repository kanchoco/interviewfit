import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { dataDir } from "@/lib/db/file-repository";
import { AUDIO_BUCKET, getSupabaseAdmin, supabaseConfigured } from "@/lib/supabase/admin";

/**
 * 비공개 음성 저장소
 * - Supabase 설정 시: 비공개 버킷 interview-audio/{userId}/{answerId}.{ext}
 * - 그 외(개발): .data/audio/...
 * 재생은 소유권 확인 + 단기 서명 URL(/api/answers/[id]/audio?exp&sig)로만 허용 (버킷은 공개하지 않음).
 */

/** 서버 인스턴스가 여러 개여도 같은 서명이 통하도록 고정 비밀값 사용 */
const secret =
  process.env.AUDIO_SIGNING_SECRET ??
  (process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createHash("sha256").update(`interviewfit-audio:${process.env.SUPABASE_SERVICE_ROLE_KEY}`).digest("hex")
    : randomBytes(32).toString("hex"));

const extFor = (mime: string) =>
  mime.includes("webm")
    ? "webm"
    : mime.includes("ogg")
      ? "ogg"
      : mime.includes("mp4") || mime.includes("m4a") || mime.includes("aac")
        ? "m4a"
        : mime.includes("wav")
          ? "wav"
          : mime.includes("mpeg")
            ? "mp3"
            : "bin";

function safeSegment(s: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(s)) throw new Error("invalid storage key");
  return s;
}

function parseKey(key: string) {
  const [u, f] = key.split("/");
  safeSegment(u);
  if (!f || !/^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(f)) throw new Error("invalid storage key");
  return { u, f };
}

export async function saveAudio(userId: string, answerId: string, data: Buffer, mime: string): Promise<string> {
  const key = `${safeSegment(userId)}/${safeSegment(answerId)}.${extFor(mime)}`;
  if (supabaseConfigured()) {
    const { error } = await getSupabaseAdmin().storage.from(AUDIO_BUCKET).upload(key, data, { contentType: mime, upsert: false });
    if (error) throw new Error(`[storage] upload: ${error.message}`);
    return key;
  }
  const dir = path.join(dataDir(), "audio", safeSegment(userId));
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dataDir(), "audio", key), data);
  return key;
}

export async function readAudio(key: string): Promise<Buffer> {
  const { u, f } = parseKey(key);
  if (supabaseConfigured()) {
    const { data, error } = await getSupabaseAdmin().storage.from(AUDIO_BUCKET).download(`${u}/${f}`);
    if (error || !data) throw new Error(`[storage] download: ${error?.message ?? "empty"}`);
    return Buffer.from(await data.arrayBuffer());
  }
  return fs.readFile(path.join(dataDir(), "audio", u, f));
}

export async function deleteUserAudio(userId: string) {
  const u = safeSegment(userId);
  if (supabaseConfigured()) {
    const bucket = getSupabaseAdmin().storage.from(AUDIO_BUCKET);
    // 100개씩 나눠 목록 조회 후 삭제
    for (;;) {
      const { data, error } = await bucket.list(u, { limit: 100 });
      if (error) throw new Error(`[storage] list: ${error.message}`);
      if (!data?.length) break;
      const { error: rmErr } = await bucket.remove(data.map((o) => `${u}/${o.name}`));
      if (rmErr) throw new Error(`[storage] remove: ${rmErr.message}`);
      if (data.length < 100) break;
    }
    return;
  }
  await fs.rm(path.join(dataDir(), "audio", u), { recursive: true, force: true });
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
