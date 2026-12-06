import { defineConfig } from "@playwright/test";

/**
 * - unit:   도메인 로직 (브라우저 없음)
 * - public: 퍼블릭 페이지 회귀 (프로덕션 빌드, next start)
 * - app:    로그인 이후 앱 (next dev: 개발용 로컬 계정 + 파일 저장소, 가짜 마이크)
 * 실행 전 `npm run build` 필요 (public)
 */
const publicPort = Number(process.env.PORT ?? 3100);
const appPort = Number(process.env.APP_PORT ?? 3101);
const channel = process.env.PW_CHANNEL ?? "chrome";
/** file(기본): 개발용 파일 저장소 / supabase: .env.local의 Supabase로 앱 E2E 실행 (npm run test:supabase) */
const backend = process.env.TEST_BACKEND === "supabase" ? "supabase" : "file";
/**
 * 발표용 계정 비밀번호는 저장소에 두지 않는다. 자동 테스트는 테스트 전용 DB(.data-test)에
 * 별도 값으로 시드하며, 실행자가 DEMO_TEST_PASSWORD를 주면 그 값을 쓴다.
 */
process.env.DEMO_TEST_PASSWORD ||= "e2e-only-Seed#Pass";
const appEnv = `APP_ENV=local DEMO_ACCOUNT_ENABLED=true AUTH_SIGNUP_LIMIT_PER_HOUR=1000 OPENAI_API_KEY= GROQ_API_KEY=`;

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  workers: 1,
  projects: [
    { name: "unit", testMatch: /unit\/.*\.spec\.ts/ },
    {
      name: "public",
      testMatch: /(landing|public-pages)\.spec\.ts/,
      use: { baseURL: `http://localhost:${publicPort}`, channel },
    },
    {
      name: "app",
      testMatch: /tests[\\/](app|auth|demo|notifications|mobile)\.spec\.ts$/,
      timeout: 180_000,
      expect: { timeout: 20_000 },
      use: {
        baseURL: `http://localhost:${appPort}`,
        channel,
        permissions: ["microphone"],
        launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"] },
        navigationTimeout: 120_000,
      },
    },
  ],
  webServer: [
    ...(backend === "file"
      ? [
          {
            command: `npm run start -- -p ${publicPort}`,
            port: publicPort,
            reuseExistingServer: true,
            timeout: 120_000,
          },
        ]
      : []),
    {
      // 테스트 전용 파일 DB를 비우고 발표용 계정·샘플을 시드한 뒤 dev 서버 실행 (가입 테스트는 매번 새 계정)
      command:
        backend === "file"
          ? `rm -rf .data-test && ENABLE_DEMO_SEED=true APP_ENV=local DATA_BACKEND=file IF_DATA_DIR=.data-test npx tsx --conditions=react-server scripts/seed-demo.ts && NEXT_DIST_DIR=.next-dev DATA_BACKEND=file IF_DATA_DIR=.data-test ${appEnv} npx next dev -p ${appPort}`
          : `NEXT_DIST_DIR=.next-dev DATA_BACKEND=supabase ${appEnv} npx next dev -p ${appPort}`,
      port: appPort,
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
