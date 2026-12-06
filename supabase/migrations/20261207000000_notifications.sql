-- InterviewFit Phase 5: 앱 내 알림, 수신 설정, 운영 공지
-- 적용: 20261206000000_auth_and_demo.sql 다음에 SQL Editor에서 실행 (여러 번 실행해도 안전)
--
-- - 알림은 서버(service role)에서만 생성한다. 클라이언트 생성 API 없음
-- - (user_id, event_key) unique로 같은 이벤트의 중복 알림을 막는다
-- - RLS를 켜고 정책을 두지 않는다 (anon 접근 차단, 서버가 세션의 user_id로만 조회)

-- ───────── 운영 공지 (서비스 공지·질문 안내 본문) ─────────
create table if not exists public.notices (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'service_notice' check (kind in ('service_notice', 'question_update')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 4000),
  published_at timestamptz not null default now(),
  is_demo boolean not null default false
);

-- ───────── 알림 ─────────
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.app_users (id) on delete cascade,
  type text not null check (type in ('feedback_ready', 'weekly_report', 'practice_recommendation', 'question_update', 'service_notice', 'account_security')),
  title text not null check (char_length(title) between 1 and 120),
  message text not null check (char_length(message) <= 400),
  -- 연결 대상 (kind별 허용 경로는 서버 allowlist로 해석)
  target jsonb not null default '{}'::jsonb,
  event_key text not null check (char_length(event_key) between 1 and 200),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  is_demo boolean not null default false,
  constraint notifications_user_event_key unique (user_id, event_key)
);
create index if not exists notifications_user_created_idx on public.notifications (user_id, created_at desc, id desc);
create index if not exists notifications_user_unread_idx on public.notifications (user_id) where read_at is null;

-- ───────── 수신 설정 (앱 내 알림, 유형별). 행이 없으면 모두 켜짐 ─────────
create table if not exists public.notification_preferences (
  user_id uuid primary key references public.app_users (id) on delete cascade,
  feedback_ready boolean not null default true,
  weekly_report boolean not null default true,
  practice_recommendation boolean not null default true,
  question_update boolean not null default true,
  service_notice boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.notices enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;

-- 모두 읽음: 요청 시점까지 생성된 읽지 않은 알림만 (동시에 생긴 새 알림은 유지)
create or replace function public.if_mark_all_notifications_read(p_user_id uuid, p_before timestamptz)
returns int
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_count int;
begin
  update public.notifications
    set read_at = now()
    where user_id = p_user_id and read_at is null and created_at <= p_before;
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.if_mark_all_notifications_read(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.if_mark_all_notifications_read(uuid, timestamptz) to service_role;
