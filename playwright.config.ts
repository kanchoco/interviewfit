import { defineConfig } from "@playwright/test";

const port = Number(process.env.PORT ?? 3100);

export default defineConfig({
  testDir: "./tests",
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${port}`,
    // 로컬 Chrome 사용. 없으면 `npx playwright install chromium` 후 channel 제거
    channel: process.env.PW_CHANNEL ?? "chrome",
  },
  webServer: {
    command: `npm run start -- -p ${port}`,
    port,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
