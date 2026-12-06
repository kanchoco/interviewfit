import { expect, test, type Page } from "@playwright/test";

const publicPages = ["/", "/how-it-works", "/pricing", "/terms", "/privacy", "/login", "/signup", "/forgot-password"];
const appPages = [
  "/dashboard",
  "/interview/setup",
  "/reports",
  "/experiences",
  "/practice",
  "/progress",
  "/notifications",
  "/settings",
  "/settings/notifications",
  "/settings/subscription",
];
const widths = [320, 360, 390, 768];

async function overflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

test.describe("모바일 QA · 퍼블릭", () => {
  for (const w of [320, 360, 390]) {
    test(`랜딩 헤더에 로그인과 시작하기가 바로 보인다 @${w}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto("/");
      const header = page.locator("header").first();
      const login = header.getByRole("link", { name: "로그인", exact: true });
      await expect(login).toBeVisible();
      await expect(header.getByRole("link", { name: "시작하기", exact: true })).toBeVisible();
      await expect(header.getByRole("button", { name: "메뉴 열기" })).toBeVisible();
      const box = await login.boundingBox();
      expect(box!.x + box!.width).toBeLessThanOrEqual(w);
      expect(box!.height).toBeGreaterThanOrEqual(40);
      expect(box!.height, "로그인 글자가 줄바꿈되지 않아야 한다").toBeLessThanOrEqual(48);
      await login.click();
      await expect(page).toHaveURL(/\/login$/);
    });
  }

  test("모바일 메뉴에서 주요 페이지와 로그인에 접근할 수 있다", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    const menu = page.locator("#mobile-menu");
    for (const name of ["서비스 소개", "이용 방법", "요금제", "로그인"]) {
      await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });

  for (const path of publicPages) {
    test(`가로 넘침 없음 ${path}`, async ({ page }) => {
      for (const w of widths) {
        await page.setViewportSize({ width: w, height: 800 });
        await page.goto(path);
        expect(await overflow(page), `${path} @${w}`).toBeLessThanOrEqual(0);
      }
    });
  }
});

test.describe("모바일 QA · 로그인 후", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("이메일 또는 아이디").fill("testuser01");
    await page.getByLabel("비밀번호", { exact: true }).fill(process.env.DEMO_TEST_PASSWORD ?? "e2e-only-Seed#Pass");
    await page.getByRole("button", { name: "로그인", exact: true }).click();
    await page.waitForURL((u) => u.pathname === "/dashboard");
  });

  test("앱 페이지 가로 넘침 없음", async ({ page }) => {
    test.setTimeout(240_000);
    const fails: string[] = [];
    for (const path of appPages) {
      for (const w of widths) {
        await page.setViewportSize({ width: w, height: 800 });
        await page.goto(path);
        const o = await overflow(page);
        if (o > 0) fails.push(`${path} @${w}: ${o}px`);
      }
    }
    expect(fails).toEqual([]);
  });

  test("모바일 드로어와 계정 메뉴로 알림·설정·로그아웃에 접근할 수 있다", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/dashboard");
    await expect(page.getByRole("button", { name: /알림/ }).first()).toBeVisible();
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await expect(page.getByRole("link", { name: "모의면접" }).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await page.locator("button[aria-controls=account-menu]").click();
    const menu = page.locator("#account-menu");
    await expect(menu.getByRole("menuitem", { name: "설정", exact: true })).toBeVisible();
    await expect(menu.getByRole("menuitem", { name: "로그아웃" })).toBeVisible();
  });
});
