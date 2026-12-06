import "server-only";
import { supabaseConfigured } from "@/lib/supabase/admin";
import { fileNotificationStore } from "./file-store";
import { supabaseNotificationStore } from "./supabase-store";
import type { NotificationStore } from "./types";

export * from "./types";

/** 계정·연습 데이터와 같은 기준으로 저장소 선택 */
export function getNotificationStore(): NotificationStore | null {
  if (supabaseConfigured()) return supabaseNotificationStore;
  if (process.env.NODE_ENV !== "production") return fileNotificationStore;
  return null;
}
