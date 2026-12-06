import "server-only";
import { supabaseConfigured } from "@/lib/supabase/admin";
import { fileAuthStore } from "./file-store";
import { supabaseAuthStore } from "./supabase-store";
import type { AuthStore } from "./types";

export * from "./types";

/** 앱 데이터 저장소(lib/db)와 같은 기준으로 고른다: Supabase 설정이 있으면 Supabase, 없으면 개발 환경에서만 파일 */
export function getAuthStore(): AuthStore | null {
  if (supabaseConfigured()) return supabaseAuthStore;
  if (process.env.NODE_ENV !== "production") return fileAuthStore;
  return null;
}
