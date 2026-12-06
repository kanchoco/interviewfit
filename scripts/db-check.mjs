#!/usr/bin/env node
/**
 * Supabase 연결·스키마 점검: npm run db:check [-- --write]
 * - .env.local의 SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY 사용
 * - 테이블 존재, 비공개 버킷, RLS(anon 키가 있으면) 확인
 * - --write: 임시 사용자로 쓰기/읽기/삭제와 음성 업로드/삭제까지 확인 (흔적을 남기지 않음)
 */
import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";

nextEnv.loadEnvConfig(process.cwd());
const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const anonKey = process.env.SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const write = process.argv.includes("--write");

let failed = 0;
const ok = (m) => console.log(`  ✓ ${m}`);
const bad = (m) => {
  failed++;
  console.log(`  ✗ ${m}`);
};

console.log("InterviewFit DB 점검\n");
if (!url || !serviceKey) {
  console.log("SUPABASE_URL 또는 SUPABASE_SERVICE_ROLE_KEY가 .env.local에 없어요.");
  process.exit(1);
}
if (Object.keys(process.env).some((k) => k.startsWith("NEXT_PUBLIC_") && k.includes("SERVICE_ROLE"))) {
  bad("service role 키가 NEXT_PUBLIC_ 변수에 있어요. 브라우저에 노출되니 즉시 이름을 바꾸고 키를 재발급하세요.");
}
console.log(`프로젝트: ${url}`);
console.log("");

const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

console.log("[테이블]");
for (const t of ["profiles", "experiences", "interview_sessions", "answers", "evaluations", "consents", "app_users", "auth_sessions", "auth_attempts", "account_consents", "notifications", "notification_preferences", "notices"]) {
  // head 요청은 테이블이 없어도 오류 본문이 비어 있을 수 있어 limit(0) GET으로 확인
  const { count, error } = await admin.from(t).select("*", { count: "exact" }).limit(0);
  if (error || count === null) bad(`${t}: ${error?.message || "테이블 없음"} (마이그레이션을 실행했는지 확인)`);
  else ok(`${t} (${count}행)`);
}

console.log("\n[샘플 데이터 구분 컬럼]");
for (const t of ["experiences", "interview_sessions", "answers"]) {
  const { count, error } = await admin.from(t).select("*", { count: "exact" }).eq("is_sample", true).limit(0);
  if (error || count === null) bad(`${t}.is_sample: ${error?.message || "컬럼 없음"} (20261206000000_auth_and_demo.sql 실행 필요)`);
  else ok(`${t}: 샘플 ${count}행`);
}

console.log("\n[발표용 계정]");
{
  const { data, error } = await admin.from("app_users").select("id, is_demo").eq("username", "testuser01").maybeSingle();
  if (error) bad(`app_users 조회 실패: ${error.message}`);
  else if (!data) ok("없음 (npm run demo:seed 로 생성)");
  else if (!data.is_demo) bad("testuser01이 발표용 계정(is_demo)이 아니에요.");
  else {
    const { count } = await admin.from("interview_sessions").select("*", { count: "exact", head: true }).eq("user_id", data.id).eq("is_sample", true);
    ok(`있음 · 샘플 세션 ${count}건`);
  }
}

console.log("\n[음성 버킷]");
const { data: bucket, error: bErr } = await admin.storage.getBucket("interview-audio");
if (bErr || !bucket) bad(`interview-audio 버킷 없음: ${bErr?.message ?? ""}`);
else if (bucket.public) bad("interview-audio 버킷이 공개 상태예요. 비공개로 바꿔 주세요.");
else ok("interview-audio (비공개)");

if (anonKey) {
  console.log("\n[RLS: anon 키로 접근 차단]");
  const anon = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await anon.from("answers").select("id").limit(1);
  if (!error && data?.length) bad("anon 키로 answers를 읽을 수 있어요. RLS를 확인하세요.");
  else ok("anon 읽기 차단");
  const { error: insErr } = await anon.from("profiles").insert({ user_id: randomUUID() });
  if (!insErr) bad("anon 키로 profiles에 쓸 수 있어요. RLS를 확인하세요.");
  else ok("anon 쓰기 차단");
  // 테이블·함수가 아예 없으면(PGRST205/PGRST202) 차단 여부를 판단할 수 없음
  const missing = (e) => e && (e.code === "PGRST205" || e.code === "PGRST202" || /schema cache/.test(e.message ?? ""));
  const { data: users, error: usersErr } = await anon.from("app_users").select("id").limit(1);
  if (missing(usersErr)) bad("app_users 테이블이 없어 확인할 수 없어요 (마이그레이션 실행 필요)");
  else if (users?.length) bad("anon 키로 app_users를 읽을 수 있어요. RLS를 확인하세요.");
  else ok("anon 계정 테이블 차단");
  const { data: notes, error: notesErr } = await anon.from("notifications").select("id").limit(1);
  if (missing(notesErr)) bad("notifications 테이블이 없어 확인할 수 없어요 (20261207000000_notifications.sql 실행 필요)");
  else if (notes?.length) bad("anon 키로 notifications를 읽을 수 있어요. RLS를 확인하세요.");
  else ok("anon 알림 테이블 차단");
  const { error: rpcErr } = await anon.rpc("if_create_account", { p_email: "x@example.com", p_username: "rlscheck", p_password_hash: "x", p_consents: [] });
  if (missing(rpcErr)) bad("if_create_account 함수가 없어 확인할 수 없어요 (마이그레이션 실행 필요)");
  else if (!rpcErr) {
    bad("anon 키로 가입 함수를 실행할 수 있어요. 함수 권한을 확인하세요.");
    await admin.from("app_users").delete().eq("username", "rlscheck");
  } else ok("anon 가입 함수 실행 차단");
} else {
  console.log("\n[RLS] anon 키가 없어 건너뜀 (SUPABASE_ANON_KEY를 넣으면 확인)");
}

if (write) {
  console.log("\n[쓰기 왕복 테스트]");
  const uid = randomUUID();
  try {
    const { error: e1 } = await admin.from("profiles").insert({ user_id: uid, display_name: "점검" });
    if (e1) throw e1;
    const { data: s, error: e2 } = await admin
      .from("interview_sessions")
      .insert({ user_id: uid, airline_id: "ke", type: "basic", mode: "mock", input_mode: "text", questions: [{ questionId: "b-intro-1", parentQuestionId: null }], status: "created" })
      .select("id")
      .single();
    if (e2) throw e2;
    const { error: e3 } = await admin.from("answers").insert({ session_id: s.id, user_id: uid, question_id: "b-intro-1", attempt: 1, mode: "text", transcript: "점검", transcript_source: "text", status: "uploaded", idempotency_key: `check-${uid}` });
    if (e3) throw e3;
    const { error: dup } = await admin.from("answers").insert({ session_id: s.id, user_id: uid, question_id: "b-intro-1", attempt: 2, mode: "text", status: "uploaded", idempotency_key: `check-${uid}` });
    if (dup?.code === "23505") ok("중복 제출 방지(unique idempotency_key)");
    else bad("idempotency_key unique 제약이 동작하지 않아요");
    const key = `${uid}/check.webm`;
    const { error: up } = await admin.storage.from("interview-audio").upload(key, new Blob([new Uint8Array([1, 2, 3])], { type: "audio/webm" }), { contentType: "audio/webm" });
    if (up) throw up;
    await admin.storage.from("interview-audio").remove([key]);
    ok("세션·답변 저장, 음성 업로드/삭제");
    const name = `chk${uid.slice(0, 8)}`;
    const { data: newId, error: e4 } = await admin.rpc("if_create_account", { p_email: `${name}@example.com`, p_username: name, p_password_hash: "scrypt$check", p_consents: [{ purpose: "terms", version: "check", agreed: true }] });
    if (e4) throw e4;
    const { error: dupUser } = await admin.rpc("if_create_account", { p_email: `${name}@example.com`, p_username: `${name}x`, p_password_hash: "x", p_consents: [] });
    if (dupUser?.code === "23505") ok("가입 트랜잭션·이메일 중복 방지");
    else bad("app_users 이메일 unique 제약이 동작하지 않아요");
    await admin.from("app_users").delete().eq("id", newId);
  } catch (e) {
    bad(`쓰기 실패: ${e.message ?? e}`);
  } finally {
    for (const t of ["evaluations", "answers", "interview_sessions", "profiles"]) await admin.from(t).delete().eq("user_id", uid);
  }
}

console.log(failed ? `\n문제 ${failed}개` : "\n모두 정상이에요.");
process.exit(failed ? 1 : 0);
