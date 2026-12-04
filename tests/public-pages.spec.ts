import { expect, test, type Page } from "@playwright/test";

const forbidden = ["무제한", "인기", "구독 시작하기", "결제 완료", "합격률", "만족도"];

async function expectNoForbiddenCopy(page: Page) {
  const text = await page.locator("main").innerText();
  for (const word of forbidden) expect(text, `금지 문구: ${word}`).not.toContain(word);
}

test.describe("헤더 내비게이션", () => {
  test("현재 페이지 aria-current와 왕복 이동", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "주요 메뉴" });
    await expect(nav.getByRole("link", { name: "서비스 소개" })).toHaveAttribute("aria-current", "page");

    await nav.getByRole("link", { name: "이용 방법" }).click();
    await expect(page).toHaveURL(/\/how-it-works$/);
    await expect(nav.getByRole("link", { name: "이용 방법" })).toHaveAttribute("aria-current", "page");
    await expect(nav.getByRole("link", { name: "서비스 소개" })).not.toHaveAttribute("aria-current", "page");

    await nav.getByRole("link", { name: "요금제" }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(nav.getByRole("link", { name: "요금제" })).toHaveAttribute("aria-current", "page");

    await nav.getByRole("link", { name: "서비스 소개" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("h1")).toContainText("나만의 AI 승무원");
  });

  test("모바일 메뉴에서도 현재 페이지 표시", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/pricing");
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await expect(page.locator("#mobile-menu").getByRole("link", { name: "요금제" })).toHaveAttribute("aria-current", "page");
    await page.locator("#mobile-menu").getByRole("link", { name: "이용 방법" }).click();
    await expect(page).toHaveURL(/\/how-it-works$/);
  });
});

test.describe("/how-it-works", () => {
  test("구성, CTA, 화면 예시 라벨", async ({ page }) => {
    const res = await page.goto("/how-it-works");
    expect(res?.status()).toBe(200);
    await expect(page).toHaveTitle(/이용 방법/);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toContainText("나만의 AI 승무원");
    await expect(page.getByRole("heading", { level: 2, name: "이용 흐름, 이렇게 진행돼요." })).toBeVisible();
    await expect(page.locator("article[id^='step-']")).toHaveCount(4);
    // 상세 미리보기 4개는 모두 '화면 예시'
    await expect(page.locator("article[id^='step-'] figure", { hasText: "화면 예시" })).toHaveCount(4);
    await expect(page.locator('main a[href="/signup"]')).toHaveCount(2); // 히어로 + 하단 CTA
    await expect(page.getByRole("link", { name: /서비스 소개 보기/ })).toHaveAttribute("href", "/");
    await expect(page.getByText("제공 예정").first()).toBeVisible();
    await expectNoForbiddenCopy(page);
  });

  test("데스크톱 노트북 미리보기와 AI 생성 이미지 표시", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/how-it-works");
    const laptop = page.getByRole("figure", { name: /가상의 면접 화면 예시/ });
    await expect(laptop).toBeVisible();
    await expect(laptop).toContainText("AI 생성 이미지");
    const img = laptop.locator("img");
    await expect(img).toHaveAttribute("alt", "가상의 면접 화면 예시");
    await expect(img).toHaveAttribute("width", "1000");
  });

  test("단계 카드 앵커 이동", async ({ page }) => {
    await page.goto("/how-it-works");
    for (const n of [1, 2, 3, 4]) {
      await page.locator(`a[href="#step-${n}"]`).click();
      await expect(page).toHaveURL(new RegExp(`#step-${n}$`));
      await expect(page.locator(`#step-${n}`)).toBeInViewport();
    }
  });
});

test.describe("/pricing", () => {
  test("요금제 카드와 정책 표현", async ({ page }) => {
    const res = await page.goto("/pricing");
    expect(res?.status()).toBe(200);
    await expect(page).toHaveTitle(/요금제/);
    await expect(page.locator("h1")).toHaveText("필요한 만큼, 부담 없이 시작하세요.");
    for (const name of ["무료 시작", "월 구독", "전문가 코칭"]) {
      await expect(page.getByRole("heading", { level: 3, name, exact: true })).toBeVisible();
    }
    await expect(page.getByText("월 9,900원", { exact: true })).toBeVisible();
    await expect(page.getByText("현재 기획 중인 가격이에요")).toBeVisible();
    await expect(page.locator("main").getByText("추천", { exact: true })).toBeVisible();
    await expect(page.getByText("다양한 이용 옵션도 준비 중이에요.")).toBeVisible();
    // 결제 미연동: 가입 경로만 연결, 결제 폼 없음
    await expect(page.locator("main form")).toHaveCount(0);
    await expect(page.locator('main a[href="/signup"]')).toHaveCount(2); // 월 구독 카드 + 하단 CTA
    await expectNoForbiddenCopy(page);
  });

  test("FAQ 아코디언 키보드 조작", async ({ page }) => {
    await page.goto("/pricing");
    const buttons = page.locator("main button[aria-controls^='faq-']");
    await expect(buttons).toHaveCount(4);

    const first = buttons.nth(0);
    const panelId = await first.getAttribute("aria-controls");
    const panel = page.locator(`#${panelId}`);
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();

    await first.focus();
    await page.keyboard.press("Enter");
    await expect(first).toHaveAttribute("aria-expanded", "true");
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute("role", "region");
    await expect(panel).toContainText("기획 중인 가격");

    await page.keyboard.press("Space");
    await expect(first).toHaveAttribute("aria-expanded", "false");
    await expect(panel).toBeHidden();

    // Tab으로 다음 질문 이동 후 열기
    await page.keyboard.press("Tab");
    await expect(buttons.nth(1)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#faq-free-panel")).toContainText("아직 정해지지 않았");
  });

  test("모바일 FAQ 터치", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/pricing");
    const btn = page.locator("#faq-cancel-button");
    const box = await btn.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await btn.click();
    await expect(page.locator("#faq-cancel-panel")).toBeVisible();
  });
});

for (const path of ["/", "/how-it-works", "/pricing"]) {
  for (const width of [1440, 1200, 1024, 768, 390, 320]) {
    test(`${path} ${width}px 가로 overflow 없음`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBe(0);
    });
  }
}
