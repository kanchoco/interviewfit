-- InterviewFit Phase 4: 자체 계정(아이디·이메일·비밀번호), 로그인 세션, 가입 동의, 샘플 데이터 구분
-- 적용: 20261205000000_interviewfit_init.sql 다음에 SQL Editor에서 실행 (여러 번 실행해도 안전)
--
-- - 비밀번호는 앱 서버에서 scrypt로 해시한 값만 저장한다 (평문 저장 없음).
-- - 세션 토큰은 SHA-256 해시만 저장한다. 쿠키 원문이 유출되지 않는 한 DB만으로 세션을 만들 수 없다.
-- - 모든 테이블은 RLS를 켜고 정책을 두지 않는다 (service role로만 접근).

-- ───────── 계정 ─────────
create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  username text not null,
  password_hash text not null,
  email_verified_at timestamptz,
  -- 발표·개발용 시드 계정 표시. 공개 운영 환경에서는 로그인 차단
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  disabled_at timestamptz,
  constraint app_users_email_lower check (email = lower(email) and char_length(email) <= 254),
  constraint app_users_username_format check (username ~ '^[a-z0-9]{4,20}$')
);
create unique index if not exists app_users_email_key on public.app_users (email);
create unique index if not exists app_users_username_key on public.app_users (username);

-- ───────── 로그인 세션 (토큰 해시) ─────────
create table if not exists public.auth_sessions (
  token_hash text primary key,
  user_id uuid not null references public.app_users (id) on delete cascade,
  remember boolean not null default false,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists auth_sessions_user_idx on public.auth_sessions (user_id);
create index if not exists auth_sessions_expires_idx on public.auth_sessions (expires_at);

-- ───────── 로그인·가입 시도 제한 (키는 식별자/IP의 해시) ─────────
create table if not exists public.auth_attempts (
  key text primary key,
  count int not null default 0,
  window_start timestamptz not null default now()
);

-- ───────── 가입 약관 동의 (필수/선택, 버전, 시각) ─────────
create table if not exists public.account_consents (
  user_id uuid not null references public.app_users (id) on delete cascade,
  purpose text not null check (purpose in ('terms', 'privacy_collection', 'marketing')),
  version text not null,
  agreed boolean not null,
  decided_at timestamptz not null default now(),
  primary key (user_id, purpose)
);

-- ───────── 샘플(합성) 데이터 구분 ─────────
alter table public.experiences add column if not exists is_sample boolean not null default false;
alter table public.interview_sessions add column if not exists is_sample boolean not null default false;
alter table public.answers add column if not exists is_sample boolean not null default false;

-- 합성 fixture의 답변 시간 출처 허용
alter table public.answers drop constraint if exists answers_duration_source_check;
alter table public.answers add constraint answers_duration_source_check
  check (duration_source is null or duration_source in ('client_clamped', 'transcription', 'audio_metadata', 'synthetic_fixture'));

alter table public.app_users enable row level security;
alter table public.auth_sessions enable row level security;
alter table public.auth_attempts enable row level security;
alter table public.account_consents enable row level security;

-- ───────── 가입 트랜잭션: 계정 + 동의를 한 번에 저장 ─────────
-- 중복이면 unique violation(23505)을 그대로 올려 앱이 이메일/아이디 중복으로 안내한다.
create or replace function public.if_create_account(
  p_email text,
  p_username text,
  p_password_hash text,
  p_consents jsonb
) returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_id uuid;
  c jsonb;
begin
  insert into public.app_users (email, username, password_hash)
  values (p_email, p_username, p_password_hash)
  returning id into v_id;

  for c in select * from jsonb_array_elements(coalesce(p_consents, '[]'::jsonb)) loop
    insert into public.account_consents (user_id, purpose, version, agreed, decided_at)
    values (v_id, c->>'purpose', c->>'version', (c->>'agreed')::boolean, now());
  end loop;

  return v_id;
end;
$$;

-- ───────── 시도 횟수 원자적 증가. 창이 지났으면 1부터 다시 센다 ─────────
create or replace function public.if_add_attempt(p_key text, p_window_seconds int)
returns int
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_count int;
begin
  insert into public.auth_attempts as a (key, count, window_start)
  values (p_key, 1, now())
  on conflict (key) do update
    set count = case when a.window_start < now() - make_interval(secs => p_window_seconds) then 1 else a.count + 1 end,
        window_start = case when a.window_start < now() - make_interval(secs => p_window_seconds) then now() else a.window_start end
  returning count into v_count;
  return v_count;
end;
$$;

revoke all on function public.if_create_account(text, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.if_add_attempt(text, int) from public, anon, authenticated;
grant execute on function public.if_create_account(text, text, text, jsonb) to service_role;
grant execute on function public.if_add_attempt(text, int) to service_role;
