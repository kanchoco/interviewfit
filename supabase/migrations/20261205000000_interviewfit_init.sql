-- InterviewFit Supabase 초기 스키마
-- 적용: Supabase 대시보드 > SQL Editor에 전체 붙여넣고 실행 (또는 supabase db push)
-- 여러 번 실행해도 안전하도록 IF NOT EXISTS / ON CONFLICT 사용
--
-- 접근 방식
-- - 앱 서버(Next.js Route Handler / Server Component)만 service role 키로 접근한다.
-- - 브라우저에는 Supabase 키를 노출하지 않는다.
-- - RLS를 켜고 정책을 두지 않아 anon/authenticated 키로는 어떤 행도 읽거나 쓸 수 없다 (service role은 RLS 우회).
-- - 사용자 구분은 앱이 user_id로 한다. 현재는 테스트 계정(TEST_ACCOUNT_ID) 하나를 사용.
-- - 항공사·질문·평가 기준은 코드(src/config, src/content)가 단일 source of truth이므로 테이블로 두지 않는다.

create extension if not exists pgcrypto;

-- ───────── 프로필 ─────────
create table if not exists public.profiles (
  user_id uuid primary key,
  display_name text check (display_name is null or char_length(display_name) <= 20),
  target_airline_id text,
  updated_at timestamptz not null default now()
);

-- ───────── 경험 카드 ─────────
create table if not exists public.experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null check (char_length(title) between 1 and 60),
  tags text[] not null default '{}',
  situation text not null default '' check (char_length(situation) <= 600),
  task text not null default '' check (char_length(task) <= 600),
  action text not null default '' check (char_length(action) <= 600),
  result text not null default '' check (char_length(result) <= 600),
  lesson text not null default '' check (char_length(lesson) <= 600),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists experiences_user_updated_idx on public.experiences (user_id, updated_at desc);

-- ───────── 모의면접 세션 ─────────
create table if not exists public.interview_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  airline_id text not null,
  type text not null check (type in ('basic', 'advanced', 'custom')),
  mode text not null check (mode in ('mock', 'practice')),
  input_mode text not null check (input_mode in ('voice', 'text')),
  experience_ids text[] not null default '{}',
  -- [{ "questionId": "b-intro-1", "parentQuestionId": null }, ...]
  questions jsonb not null default '[]'::jsonb,
  status text not null check (status in ('created', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists interview_sessions_user_created_idx on public.interview_sessions (user_id, created_at desc);

-- ───────── 답변 (재답변은 parent_answer_id를 가진 새 행) ─────────
create table if not exists public.answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.interview_sessions (id) on delete cascade,
  user_id uuid not null,
  question_id text not null,
  attempt int not null check (attempt >= 1),
  parent_answer_id uuid references public.answers (id) on delete set null,
  mode text not null check (mode in ('voice', 'text')),
  -- 활성 녹음 시간(ms). 텍스트 답변은 null
  active_ms int check (active_ms is null or (active_ms > 0 and active_ms <= 120000)),
  duration_source text check (duration_source is null or duration_source in ('client_clamped', 'transcription', 'audio_metadata')),
  submitted_at timestamptz not null default now(),
  audio_key text,
  audio_mime text,
  transcript text,
  transcript_source text check (transcript_source is null or transcript_source in ('stt', 'text')),
  segments jsonb,
  status text not null check (status in ('uploaded', 'transcribing', 'transcription_failed', 'transcription_unavailable', 'evaluating', 'evaluation_failed', 'answered')),
  error text,
  idempotency_key text not null,
  unique (user_id, idempotency_key)
);
create index if not exists answers_user_submitted_idx on public.answers (user_id, submitted_at);
create index if not exists answers_session_idx on public.answers (session_id);

-- ───────── 평가 결과 (서버에서만 생성) ─────────
create table if not exists public.evaluations (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null references public.answers (id) on delete cascade,
  user_id uuid not null,
  rubric_version text not null,
  model_version text not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists evaluations_user_idx on public.evaluations (user_id);
create index if not exists evaluations_answer_idx on public.evaluations (answer_id, created_at desc);

-- ───────── 동의 기록 ─────────
create table if not exists public.consents (
  user_id uuid not null,
  purpose text not null check (purpose in ('voice_processing', 'expert_review', 'dataset_reuse', 'sample_publication')),
  version text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (user_id, purpose)
);

-- ───────── RLS: 정책 없음 = anon/authenticated 접근 전면 차단 ─────────
alter table public.profiles enable row level security;
alter table public.experiences enable row level security;
alter table public.interview_sessions enable row level security;
alter table public.answers enable row level security;
alter table public.evaluations enable row level security;
alter table public.consents enable row level security;

-- ───────── 비공개 음성 버킷 ─────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'interview-audio',
  'interview-audio',
  false,
  12582912,
  array['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/x-m4a', 'audio/aac']
)
on conflict (id) do update set public = false;
