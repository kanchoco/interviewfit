-- InterviewFit Phase 3 사용자 플랫폼 스키마 (제안, Postgres 15+ / Supabase 호환)
-- 현재 저장소에는 DB가 없어 개발 환경은 src/lib/db/file-repository.ts(파일 저장소)를 사용한다.
-- 운영 DB 연결 시 이 스키마를 기준으로 Repository 어댑터를 구현한다.
-- auth.uid()는 인증 공급자(Supabase Auth 등)의 현재 사용자 ID를 가정한다.

create table airlines (
  id text primary key,
  name text not null,
  aliases text[] not null default '{}',
  rubric_status text not null default 'generic' check (rubric_status in ('generic', 'reviewed')),
  enabled boolean not null default true,
  source text,
  reviewed_at timestamptz,
  rubric_version text
);

create table profiles (
  user_id uuid primary key,
  display_name text,
  target_airline_id text references airlines(id),
  updated_at timestamptz not null default now()
);

create table experiences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null check (char_length(title) <= 60),
  s text not null default '', t text not null default '', a text not null default '', r text not null default '',
  lesson text not null default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on experiences (user_id, updated_at desc);

create table questions (
  id text primary key,
  airline_id text references airlines(id),      -- null = 공통 연습 질문
  parent_id text references questions(id),      -- 꼬리질문
  type text not null check (type in ('basic', 'advanced', 'custom')),
  category text not null,
  text text not null,
  source text not null,
  verified_at timestamptz                       -- 검수 전 null
);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  airline_id text not null references airlines(id),
  type text not null,
  mode text not null check (mode in ('mock', 'practice')),
  input_mode text not null check (input_mode in ('voice', 'text')),
  experience_ids uuid[] not null default '{}',
  question_ids text[] not null,
  status text not null check (status in ('created', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index on sessions (user_id, created_at desc);

create table answers (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  user_id uuid not null,
  question_id text not null references questions(id),
  attempt int not null check (attempt >= 1),
  parent_answer_id uuid references answers(id),
  mode text not null check (mode in ('voice', 'text')),
  active_ms int check (active_ms is null or (active_ms > 0 and active_ms <= 120000)),
  duration_source text,
  submitted_at timestamptz not null default now(),
  audio_key text,
  audio_mime text,
  transcript text,
  transcript_source text,
  segments jsonb,
  status text not null,
  error text,
  idempotency_key text not null,
  unique (user_id, idempotency_key)
);
create index on answers (user_id, submitted_at);

create table evaluations (
  id uuid primary key default gen_random_uuid(),
  answer_id uuid not null references answers(id) on delete cascade,
  user_id uuid not null,
  rubric_version text not null,
  model_version text not null,
  result_json jsonb not null,
  created_at timestamptz not null default now()
);

create table consents (
  user_id uuid not null,
  purpose text not null check (purpose in ('voice_processing', 'expert_review', 'dataset_reuse', 'sample_publication')),
  version text not null,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (user_id, purpose)
);

-- 소유권: 모든 사용자 데이터는 본인만 조회·수정·삭제
alter table profiles enable row level security;
alter table experiences enable row level security;
alter table sessions enable row level security;
alter table answers enable row level security;
alter table evaluations enable row level security;
alter table consents enable row level security;

create policy own_profiles on profiles for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_experiences on experiences for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_sessions on sessions for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_answers on answers for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- 평가는 서버(service role)만 작성, 사용자는 조회만
create policy read_own_evaluations on evaluations for select using (user_id = auth.uid());
create policy own_consents on consents for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- 공개 참조 데이터
alter table airlines enable row level security;
alter table questions enable row level security;
create policy read_airlines on airlines for select using (true);
create policy read_questions on questions for select using (true);

-- 음성 파일은 비공개 버킷(interview-audio/{user_id}/{answer_id}.webm)에 저장하고 단기 signed URL로만 재생
