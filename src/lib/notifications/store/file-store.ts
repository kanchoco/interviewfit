import { randomUUID } from "crypto";
import { read, tx } from "@/lib/db/file-repository";
import { defaultPreferences, preferenceTypes, type NotificationRecord } from "../types";
import type { NotificationStore } from "./types";

/** 개발용 파일 저장소 (.data/db.json). 운영에서는 쓰지 않는다 */
const byNewest = (a: NotificationRecord, b: NotificationRecord) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id);
const copy = <T extends object>(v: T | undefined | null): T | null => (v ? { ...v } : null);

export const fileNotificationStore: NotificationStore = {
  kind: "file",

  insert: (n) =>
    tx((t) => {
      if (t.notifications.some((x) => x.userId === n.userId && x.eventKey === n.eventKey)) return null;
      const rec: NotificationRecord = {
        id: n.id ?? randomUUID(),
        userId: n.userId,
        type: n.type,
        title: n.title,
        message: n.message,
        target: n.target,
        eventKey: n.eventKey,
        createdAt: n.createdAt ?? new Date().toISOString(),
        readAt: n.readAt ?? null,
        isDemo: n.isDemo ?? false,
      };
      t.notifications.push(rec);
      return { ...rec };
    }),

  upsertDemo: (n) =>
    tx((t) => {
      const rec: NotificationRecord = { ...n, isDemo: true, readAt: n.readAt };
      const i = t.notifications.findIndex((x) => x.userId === n.userId && x.eventKey === n.eventKey);
      if (i >= 0) t.notifications[i] = { ...rec, id: t.notifications[i].id };
      else t.notifications.push(rec);
    }),

  list: (userId, q) =>
    read((t) =>
      t.notifications
        .filter((n) => n.userId === userId)
        .filter((n) => !q.types || q.types.includes(n.type))
        .filter((n) => !q.unreadOnly || !n.readAt)
        .filter((n) => !q.cursor || n.createdAt < q.cursor.createdAt || (n.createdAt === q.cursor.createdAt && n.id < q.cursor.id))
        .sort(byNewest)
        .slice(0, q.limit)
        .map((n) => ({ ...n })),
    ),

  unreadCount: (userId) => read((t) => t.notifications.filter((n) => n.userId === userId && !n.readAt).length),
  get: (userId, id) => read((t) => copy(t.notifications.find((n) => n.userId === userId && n.id === id))),

  markRead: (userId, id) =>
    tx((t) => {
      const n = t.notifications.find((x) => x.userId === userId && x.id === id);
      if (!n) return null;
      n.readAt ??= new Date().toISOString();
      return { ...n };
    }),

  markAllRead: (userId, before) =>
    tx((t) => {
      const at = new Date().toISOString();
      let count = 0;
      for (const n of t.notifications)
        if (n.userId === userId && !n.readAt && n.createdAt <= before) {
          n.readAt = at;
          count++;
        }
      return count;
    }),

  deleteDemo: (userId) =>
    tx((t) => {
      const before = t.notifications.length;
      t.notifications = t.notifications.filter((n) => !(n.userId === userId && n.isDemo));
      return before - t.notifications.length;
    }),

  getPreferences: (userId) =>
    read((t) => {
      const p = t.notificationPreferences.find((x) => x.userId === userId);
      return Object.fromEntries(preferenceTypes.map((k) => [k, p ? p[k] : defaultPreferences[k]])) as typeof defaultPreferences;
    }),
  setPreferences: (userId, prefs) =>
    tx((t) => {
      const updatedAt = new Date().toISOString();
      const row = { userId, ...prefs, updatedAt };
      const i = t.notificationPreferences.findIndex((x) => x.userId === userId);
      if (i >= 0) t.notificationPreferences[i] = row;
      else t.notificationPreferences.push(row);
      return { ...prefs, updatedAt };
    }),

  createNotice: (n) =>
    tx((t) => {
      const notice = { id: n.id ?? randomUUID(), kind: n.kind, title: n.title, body: n.body, publishedAt: n.publishedAt ?? new Date().toISOString(), isDemo: n.isDemo };
      const i = t.notices.findIndex((x) => x.id === notice.id);
      if (i >= 0) t.notices[i] = notice;
      else t.notices.push(notice);
      return { ...notice };
    }),
  getNotice: (id) => read((t) => copy(t.notices.find((n) => n.id === id))),
  listActiveUserIds: ({ includeDemo }) => read((t) => t.users.filter((u) => !u.disabledAt && (includeDemo || !u.isDemo)).map((u) => u.id)),
};
