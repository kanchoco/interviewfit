import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { defaultPreferences, parseTarget, preferenceTypes, type NotificationPreferences, type NotificationRecord, type NotificationType } from "../types";
import type { Notice, NotificationStore } from "./types";

/** Supabase(Postgres) 알림 저장소. service role로만 접근, 모든 조회에 user_id 조건 */
type Row = {
  id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  message: string;
  target: unknown;
  event_key: string;
  created_at: string;
  read_at: string | null;
  is_demo: boolean;
};
type NoticeRow = { id: string; kind: Notice["kind"]; title: string; body: string; published_at: string; is_demo: boolean };

const db = () => getSupabaseAdmin();
const iso = (v: string | null) => (v ? new Date(v).toISOString() : null);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function check(error: PostgrestError | null, what: string) {
  if (error) throw new Error(`[supabase] ${what}: ${error.code ?? ""} ${error.message}`);
}
const toRecord = (r: Row): NotificationRecord => ({
  id: r.id,
  userId: r.user_id,
  type: r.type,
  title: r.title,
  message: r.message,
  target: parseTarget(r.target),
  eventKey: r.event_key,
  createdAt: iso(r.created_at)!,
  readAt: iso(r.read_at),
  isDemo: r.is_demo,
});
const toNotice = (r: NoticeRow): Notice => ({ id: r.id, kind: r.kind, title: r.title, body: r.body, publishedAt: iso(r.published_at)!, isDemo: r.is_demo });

export const supabaseNotificationStore: NotificationStore = {
  kind: "supabase",

  async insert(n) {
    // 같은 이벤트 키가 이미 있으면 아무것도 하지 않음 (ON CONFLICT DO NOTHING)
    const { data, error } = await db()
      .from("notifications")
      .upsert(
        {
          ...(n.id ? { id: n.id } : {}),
          user_id: n.userId,
          type: n.type,
          title: n.title,
          message: n.message,
          target: n.target,
          event_key: n.eventKey,
          ...(n.createdAt ? { created_at: n.createdAt } : {}),
          read_at: n.readAt ?? null,
          is_demo: n.isDemo ?? false,
        },
        { onConflict: "user_id,event_key", ignoreDuplicates: true },
      )
      .select("*");
    check(error, "insert notification");
    const row = (data as Row[] | null)?.[0];
    return row ? toRecord(row) : null;
  },

  async upsertDemo(n) {
    const { error } = await db()
      .from("notifications")
      .upsert(
        { id: n.id, user_id: n.userId, type: n.type, title: n.title, message: n.message, target: n.target, event_key: n.eventKey, created_at: n.createdAt, read_at: n.readAt, is_demo: true },
        { onConflict: "user_id,event_key" },
      );
    check(error, "upsert demo notification");
  },

  async list(userId, q) {
    if (!UUID_RE.test(userId)) return [];
    let query = db().from("notifications").select("*").eq("user_id", userId);
    if (q.types) query = query.in("type", q.types);
    if (q.unreadOnly) query = query.is("read_at", null);
    if (q.cursor) query = query.or(`created_at.lt.${q.cursor.createdAt},and(created_at.eq.${q.cursor.createdAt},id.lt.${q.cursor.id})`);
    const { data, error } = await query.order("created_at", { ascending: false }).order("id", { ascending: false }).limit(q.limit);
    check(error, "list notifications");
    return (data as Row[]).map(toRecord);
  },

  async unreadCount(userId) {
    if (!UUID_RE.test(userId)) return 0;
    const { count, error } = await db().from("notifications").select("id", { count: "exact" }).eq("user_id", userId).is("read_at", null).limit(0);
    check(error, "unread count");
    return count ?? 0;
  },

  async get(userId, id) {
    if (!UUID_RE.test(userId) || !UUID_RE.test(id)) return null;
    const { data, error } = await db().from("notifications").select("*").eq("user_id", userId).eq("id", id).maybeSingle<Row>();
    check(error, "get notification");
    return data ? toRecord(data) : null;
  },

  async markRead(userId, id) {
    if (!UUID_RE.test(userId) || !UUID_RE.test(id)) return null;
    // 이미 읽은 알림은 그대로 (멱등)
    const { error } = await db().from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).eq("id", id).is("read_at", null);
    check(error, "mark read");
    return this.get(userId, id);
  },

  async markAllRead(userId, before) {
    if (!UUID_RE.test(userId)) return 0;
    const { data, error } = await db().rpc("if_mark_all_notifications_read", { p_user_id: userId, p_before: before });
    check(error, "mark all read");
    return (data as number) ?? 0;
  },

  async deleteDemo(userId) {
    if (!UUID_RE.test(userId)) return 0;
    const { data, error } = await db().from("notifications").delete().eq("user_id", userId).eq("is_demo", true).select("id");
    check(error, "delete demo notifications");
    return data?.length ?? 0;
  },

  async getPreferences(userId) {
    if (!UUID_RE.test(userId)) return { ...defaultPreferences };
    const { data, error } = await db().from("notification_preferences").select("*").eq("user_id", userId).maybeSingle<Record<string, unknown>>();
    check(error, "get preferences");
    return Object.fromEntries(preferenceTypes.map((k) => [k, data ? data[k] === true : defaultPreferences[k]])) as NotificationPreferences;
  },
  async setPreferences(userId, prefs) {
    const updatedAt = new Date().toISOString();
    const { error } = await db()
      .from("notification_preferences")
      .upsert({ user_id: userId, ...prefs, updated_at: updatedAt }, { onConflict: "user_id" });
    check(error, "set preferences");
    return { ...prefs, updatedAt };
  },

  async createNotice(n) {
    const { data, error } = await db()
      .from("notices")
      .upsert({ ...(n.id ? { id: n.id } : {}), kind: n.kind, title: n.title, body: n.body, is_demo: n.isDemo, ...(n.publishedAt ? { published_at: n.publishedAt } : {}) }, { onConflict: "id" })
      .select("*")
      .single<NoticeRow>();
    check(error, "create notice");
    return toNotice(data!);
  },
  async getNotice(id) {
    if (!UUID_RE.test(id)) return null;
    const { data, error } = await db().from("notices").select("*").eq("id", id).maybeSingle<NoticeRow>();
    check(error, "get notice");
    return data ? toNotice(data) : null;
  },
  async listActiveUserIds({ includeDemo }) {
    let q = db().from("app_users").select("id").is("disabled_at", null);
    if (!includeDemo) q = q.eq("is_demo", false);
    const { data, error } = await q;
    check(error, "list users");
    return (data as { id: string }[]).map((r) => r.id);
  },
};
