import { expect, test, type Page } from "@playwright/test";

/** 알림: 신규 회원 빈 상태, 수신 설정, 계정 보안 이벤트, 소유권, 반응형 (next dev + 테스트 파일 DB) */
const PASSWORD = "Practice#2026";
const uid = () => `nt${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`.slice(0, 20);

async function signup(page: Page) {
  const id = uid();
  const res = await page.request.post("/api/auth/signup", {
    data: { email: `${id}@example.com`, username: id, password: PASSWORD, passwordConfirm: PASSWORD, consents: { terms: true, privacy_collection: true } },
  });
  expect(res.status()).toBe(201);
  return id;
}

test.afterEach(async ({ page }) => {
  await page.request.delete("/api/account?scope=account").catch(() => undefined);
});

test("신규 회원: 배지 없음, 빈 알림함", async ({ page }) => {
  await signup(page);
  await page.goto("/dashboard");
  const bell = page.getByRole("button", { name: /^알림, / });
  await expect(bell).toHaveAccessibleName("알림, 읽지 않은 알림 없음");
  await bell.click();
  await expect(page.getByRole("dialog", { name: "최근 알림" })).toContainText("아직 알림이 없어요.");
  await page.getByRole("dialog", { name: "최근 알림" }).getByRole("link", { name: /모든 알림 보기/ }).click();
  await expect(page).toHaveURL(/\/notifications$/);
  await expect(page.locator("main").getByText("아직 알림이 없어요.")).toBeVisible();
});

test("수신 설정 저장 후 새로고침해도 유지, 이메일·푸시는 제공 예정", async ({ page }) => {
  await signup(page);
  await page.goto("/settings/notifications");
  const sw = page.getByRole("switch", { name: /면접 피드백 완료/ });
  await expect(sw).toHaveAttribute("aria-checked", "true");
  await sw.click();
  await page.getByRole("button", { name: "설정 저장" }).click();
  await expect(page.getByText("알림 설정을 저장했어요.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("switch", { name: /면접 피드백 완료/ })).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("switch", { name: /주간 학습 리포트/ })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("제공 예정")).toHaveCount(2);
  // 알 수 없는 키·형식은 거부
  expect((await page.request.patch("/api/notifications/preferences", { data: { account_security: false } })).status()).toBe(400);
  expect((await page.request.patch("/api/notifications/preferences", { data: { weekly_report: "no" } })).status()).toBe(400);
});

test("로그인 실패 제한 → 계정 보안 알림, 다른 회원은 조회·읽음 불가", async ({ page, browser, playwright }) => {
  const id = await signup(page);
  // 쿠키 없는 별도 요청으로 비밀번호 5회 실패
  const anon = await playwright.request.newContext({ baseURL: test.info().project.use.baseURL });
  for (let i = 0; i < 5; i++) expect((await anon.post("/api/auth/login", { data: { loginId: id, password: `Wrong#${i}xxxx` } })).status()).toBe(401);
  await anon.dispose();

  await page.goto("/dashboard");
  const bell = page.getByRole("button", { name: /^알림, / });
  await expect(bell).toHaveAccessibleName("알림, 읽지 않은 알림 1개");
  const list = await (await page.request.get("/api/notifications?category=service")).json();
  expect(list.items).toHaveLength(1);
  expect(list.items[0].type).toBe("account_security");
  const nid = list.items[0].id as string;
  expect(JSON.stringify(list)).not.toContain("Wrong#");

  // 다른 회원
  const ctx = await browser.newContext();
  const op = await ctx.newPage();
  await signup(op);
  expect((await op.request.get(`/api/notifications/${nid}`)).status()).toBe(404);
  expect((await op.request.patch(`/api/notifications/${nid}/read`)).status()).toBe(404);
  await op.goto(`/notifications/${nid}`);
  await expect(op.getByText("찾을 수 없는 기록이에요.")).toBeVisible();
  await op.goto(`/notifications/${nid}/open`);
  await expect(op).toHaveURL(/\/notifications$/);
  expect((await op.request.post("/api/notifications/read-all")).ok()).toBeTruthy();
  await op.request.delete("/api/account?scope=account");
  await ctx.close();
  await page.reload();
  await expect(bell).toHaveAccessibleName("알림, 읽지 않은 알림 1개");

  // 상세 화면을 열면 읽음 처리, 보안 알림은 설정으로 연결
  await page.goto(`/notifications/${nid}`);
  await expect(page.getByRole("heading", { level: 1, name: "로그인 시도가 여러 번 실패했어요." })).toBeVisible();
  await expect(page.getByRole("link", { name: "계정 설정 보기" })).toHaveAttribute("href", "/settings");
  await expect(bell).toHaveAccessibleName("알림, 읽지 않은 알림 없음");

  // 비로그인
  const anon2 = await browser.newContext();
  expect((await anon2.request.get("/api/notifications")).status()).toBe(401);
  expect((await anon2.request.get("/api/notifications/unread-count")).status()).toBe(401);
  await anon2.close();
});

test("일반 클라이언트용 알림 생성 API 없음, 크론은 비밀값 없이는 동작 안 함", async ({ page }) => {
  await signup(page);
  expect([404, 405]).toContain((await page.request.post("/api/notifications", { data: { title: "x" } })).status());
  expect((await page.request.get("/api/cron/weekly-report")).status()).toBe(404);
});

test("모바일 390px: 드롭다운과 알림함에 가로 넘침 없음", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signup(page);
  await page.goto("/notifications");
  const ov = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await ov()).toBe(0);
  await page.getByRole("button", { name: /^알림, / }).click();
  const pop = page.getByRole("dialog", { name: "최근 알림" });
  await expect(pop).toBeVisible();
  const box = (await pop.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/settings/notifications");
  expect(await ov()).toBe(0);
});
