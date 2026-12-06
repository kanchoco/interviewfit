/**
 * 발표용 시드/초기화 스크립트 공통부 (서버 전용, 브라우저 번들에 포함되지 않음).
 * 실행: npm run demo:seed | demo:reset | demo:remove  (tsx --conditions=react-server)
 */
import { loadEnvConfig } from "@next/env";
import { readFileSync } from "fs";
import path from "path";

loadEnvConfig(process.cwd(), true);

export const DEMO_USERNAME = "testuser01";
export const DEMO_EMAIL = "testuser01@example.invalid";

export function fail(msg: string): never {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

export const flags = new Set(process.argv.slice(2));

/**
 * 실행 허용 조건 (하나라도 어긋나면 중단)
 * - ENABLE_DEMO_SEED=true 를 명시
 * - APP_ENV=local 또는 demo-staging (값이 없으면 운영으로 간주해 거부, NODE_ENV는 보지 않음)
 * - Supabase를 쓰면 DEMO_SEED_ALLOWED_DB에 대상 프로젝트(호스트 또는 ref)를 명시
 */
export async function guard(opts: { needPassword: boolean }) {
  if (process.env.ENABLE_DEMO_SEED !== "true") fail("ENABLE_DEMO_SEED=true 가 설정된 환경에서만 실행할 수 있어요.");
  const env = process.env.APP_ENV;
  if (env !== "local" && env !== "demo-staging") fail(`APP_ENV=${env ?? "(없음)"} — local 또는 demo-staging에서만 실행할 수 있어요. 공개 운영 환경에서는 시드를 거부해요.`);
  if (opts.needPassword && !process.env.DEMO_TEST_PASSWORD) fail("DEMO_TEST_PASSWORD(서버 전용 환경변수)를 설정해 주세요.");
  for (const k of Object.keys(process.env)) if (k.startsWith("NEXT_PUBLIC_") && /DEMO|PASSWORD/i.test(k)) fail(`${k}: 발표용 계정 정보는 NEXT_PUBLIC_ 변수에 둘 수 없어요.`);

  const { supabaseConfigured, supabaseUrl } = await import("@/lib/supabase/admin");
  if (supabaseConfigured()) {
    const host = new URL(supabaseUrl()!).host;
    const ref = host.split(".")[0];
    const allowed = (process.env.DEMO_SEED_ALLOWED_DB ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    if (!allowed.includes(host) && !allowed.includes(ref)) fail(`대상 DB(${host})가 DEMO_SEED_ALLOWED_DB에 없어요. 발표용 DB가 맞으면 DEMO_SEED_ALLOWED_DB=${ref} 로 명시해 주세요.`);
    return { backend: "supabase" as const, target: host };
  }
  return { backend: "file" as const, target: path.resolve(process.env.IF_DATA_DIR ?? ".data", "db.json") };
}

export function loadFixture() {
  const read = (f: string) => JSON.parse(readFileSync(path.resolve("seed", f), "utf8"));
  return { fixture: read("demo-fixture.json"), expected: read("expected-summary.json"), notificationsFixture: read("notifications.demo.json") };
}
