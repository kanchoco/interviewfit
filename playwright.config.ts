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
      testMatch: /app\.spec\.ts/,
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
      // 테스트는 여러 사용자가 필요하므로 AUTH_MODE=dev (계정마다 새 UUID)
      command:
        backend === "file"
          ? `rm -rf .data-test && NEXT_DIST_DIR=.next-dev DATA_BACKEND=file AUTH_MODE=dev IF_DATA_DIR=.data-test OPENAI_API_KEY= GROQ_API_KEY= npx next dev -p ${appPort}`
          : `NEXT_DIST_DIR=.next-dev DATA_BACKEND=supabase AUTH_MODE=dev OPENAI_API_KEY= GROQ_API_KEY= npx next dev -p ${appPort}`,
      port: appPort,
      reuseExistingServer: false,
      timeout: 180_000,
    },
  ],
});
