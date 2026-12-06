/**
 * 실행 환경 판정. NODE_ENV(빌드 방식)가 아니라 명시적인 APP_ENV로 구분한다.
 * - local: 개발자 PC (localhost 접속만 허용되는 기능이 있음)
 * - demo-staging: 접근이 제한된 발표용 별도 환경 + 독립 DB
 * - production: 공개 운영 (기본값. 값이 없거나 모르는 값이면 production으로 본다)
 */
export type AppEnv = "local" | "demo-staging" | "production";

export function appEnv(): AppEnv {
  const v = process.env.APP_ENV;
  return v === "local" || v === "demo-staging" ? v : "production";
}

const localHosts = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export function isLocalHost(host: string | null | undefined): boolean {
  if (!host) return false;
  const name = host.startsWith("[") ? host.slice(0, host.indexOf("]") + 1) : host.split(":")[0];
  return localHosts.has(name.toLowerCase());
}

/**
 * 발표용 계정(is_demo) 로그인·세션 허용 여부.
 * DEMO_ACCOUNT_ENABLED=true 이고, local(localhost 접속) 또는 demo-staging일 때만 허용한다.
 * 공개 운영(production)에서는 계정이 DB에 남아 있어도 로그인할 수 없다.
 */
export function demoAccountAllowed(host: string | null | undefined): boolean {
  if (process.env.DEMO_ACCOUNT_ENABLED !== "true") return false;
  const env = appEnv();
  if (env === "demo-staging") return true;
  if (env === "local") return isLocalHost(host);
  return false;
}
