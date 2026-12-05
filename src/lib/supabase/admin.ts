import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * 서버 전용 Supabase 클라이언트 (service role).
 * 이 키는 RLS를 우회하므로 브라우저 번들에 절대 포함하지 않는다 (NEXT_PUBLIC_ 접두사 금지).
 */
export const AUDIO_BUCKET = "interview-audio";

export function supabaseUrl(): string | undefined {
  return process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
}

/**
 * DATA_BACKEND
 * - 미설정: Supabase 환경변수가 있으면 Supabase, 없으면 개발용 파일 저장소
 * - "file": 개발·테스트에서 강제로 파일 저장소 (운영에서는 무시)
 * - "supabase": Supabase 강제 (환경변수가 없으면 오류)
 */
export function supabaseConfigured(): boolean {
  const backend = process.env.DATA_BACKEND;
  if (backend === "file" && process.env.NODE_ENV !== "production") return false;
  const ok = !!supabaseUrl() && !!process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (backend === "supabase" && !ok) throw new Error("DATA_BACKEND=supabase인데 SUPABASE_URL 또는 SUPABASE_SERVICE_ROLE_KEY가 없어요.");
  return ok;
}

let client: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (!supabaseConfigured()) throw new Error("Supabase 환경변수(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)가 없어요.");
  client ??= createClient(supabaseUrl()!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { "x-application-name": "interviewfit" } },
  });
  return client;
}
