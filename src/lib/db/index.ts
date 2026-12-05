import "server-only";
import { supabaseConfigured } from "@/lib/supabase/admin";
import { demoRepository } from "./demo-repository";
import { fileRepository } from "./file-repository";
import { supabaseRepository } from "./supabase-repository";
import type { Repository } from "./types";

export * from "./types";

/**
 * 저장소 선택
 * - 데모 모드: 읽기 전용 샘플
 * - SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY가 있으면 Supabase (개발·운영 공통)
 * - 없으면 개발 환경에서만 파일 저장소(.data), 운영에서는 null (앱 차단)
 */
export function getRepository(opts: { demo: boolean }): Repository | null {
  if (opts.demo) return demoRepository;
  if (supabaseConfigured()) return supabaseRepository;
  if (process.env.NODE_ENV !== "production") return fileRepository;
  return null;
}

export function storageBackend(): "supabase" | "file" {
  return supabaseConfigured() ? "supabase" : "file";
}
