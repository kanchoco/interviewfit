import type { NotificationPreferences, NotificationRecord, NotificationTarget, NotificationType } from "../types";

export type Notice = { id: string; kind: "service_notice" | "question_update"; title: string; body: string; publishedAt: string; isDemo: boolean };

export type NewNotification = {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  target: NotificationTarget;
  eventKey: string;
  /** 시드 전용 (일반 생성은 현재 시각, 읽지 않음) */
  createdAt?: string;
  readAt?: string | null;
  isDemo?: boolean;
  id?: string;
};

export type ListQuery = { types: NotificationType[] | null; unreadOnly: boolean; cursor: { createdAt: string; id: string } | null; limit: number };

export interface NotificationStore {
  readonly kind: "file" | "supabase";
  /** 같은 (user, eventKey)가 있으면 만들지 않고 null */
  insert(n: NewNotification): Promise<NotificationRecord | null>;
  /** 시드 전용: (user, eventKey) 기준으로 덮어쓰기 */
  upsertDemo(n: NewNotification & { id: string; createdAt: string; readAt: string | null }): Promise<void>;
  list(userId: string, q: ListQuery): Promise<NotificationRecord[]>;
  unreadCount(userId: string): Promise<number>;
  get(userId: string, id: string): Promise<NotificationRecord | null>;
  /** 읽음 처리 (이미 읽었으면 그대로). 소유자가 아니면 null */
  markRead(userId: string, id: string): Promise<NotificationRecord | null>;
  /** before 시각까지 생성된 읽지 않은 알림만 읽음 처리, 처리 수 반환 */
  markAllRead(userId: string, before: string): Promise<number>;
  deleteDemo(userId: string): Promise<number>;

  getPreferences(userId: string): Promise<NotificationPreferences>;
  setPreferences(userId: string, prefs: NotificationPreferences): Promise<NotificationPreferences & { updatedAt: string }>;

  createNotice(n: Omit<Notice, "id" | "publishedAt"> & { id?: string; publishedAt?: string }): Promise<Notice>;
  getNotice(id: string): Promise<Notice | null>;
  /** 공지 대상: 비활성화되지 않은 계정 ID */
  listActiveUserIds(opts: { includeDemo: boolean }): Promise<string[]>;
}
