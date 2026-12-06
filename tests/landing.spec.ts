import { expect, test } from "@playwright/test";

test.describe("랜딩페이지", () => {
  test("SEO 메타와 h1", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("인터뷰핏 | 나만의 AI 승무원 면접 코치");
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toContainText("나만의 AI 승무원");
    // 실재하지 않는 평점/리뷰 구조화 데이터 금지
    expect(await page.locator('script[type="application/ld+json"]').count()).toBe(0);
  });

  test("다섯 기능 섹션", async ({ page }) => {
    await page.goto("/");
    const rows = page.locator("#features article");
    await expect(rows).toHaveCount(5);
    for (const t of ["데이터 기반 평가", "면접관 출신 인간 전문가 검증", "구체적인 맞춤형 피드백", "실전형 면접 연습", "나만의 답변 설계"]) {
      await expect(page.getByRole("heading", { level: 3, name: new RegExp(t) })).toBeVisible();
    }
    // 제품 미리보기 6개(히어로 포함), '화면 예시' 배지는 표시하지 않음
    await expect(page.locator("main figure")).toHaveCount(6);
    await expect(page.locator("main")).not.toContainText("화면 예시");
    // 확정되지 않은 약속 문구 금지
    await expect(page.locator("body")).not.toContainText("무제한");
    await expect(page.getByText("전문가 피드백 제공 예정")).toBeVisible();
  });

  test("CTA 및 네비게이션 링크", async ({ page }) => {
    await page.goto("/");
    const header = page.locator("header");
    await expect(header.getByRole("link", { name: "이용 방법" })).toHaveAttribute("href", "/how-it-works");
    await expect(header.getByRole("link", { name: "요금제" })).toHaveAttribute("href", "/pricing");
    await expect(header.getByRole("link", { name: "로그인" })).toHaveAttribute("href", "/login");
    const signupLinks = page.locator('main a[href="/signup"]');
    await expect(signupLinks).toHaveCount(2);
    await expect(page.getByRole("link", { name: /서비스 자세히 보기/ })).toHaveAttribute("href", "#features");

    const footer = page.locator("footer");
    for (const [name, href] of [["이용약관", "/terms"], ["개인정보처리방침", "/privacy"]]) {
      await expect(footer.getByRole("link", { name })).toHaveAttribute("href", href);
    }
  });

  test("#features 앵커 이동", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /서비스 자세히 보기/ }).click();
    await expect(page).toHaveURL(/#features$/);
    await expect(page.locator("#features")).toBeInViewport();
  });

  for (const [path, title] of [
    ["/login", "로그인"],
    ["/signup", "회원가입"],
  ]) {
    test(`인증 페이지 ${path}`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.locator("form")).toHaveCount(1);
    });
  }

  for (const [path, title] of [
    ["/terms", "이용약관"],
    ["/privacy", "개인정보처리방침"],
  ]) {
    test(`약관 초안 페이지 ${path}`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(page.getByText("검토용 초안", { exact: true })).toBeVisible();
      // 확정되지 않은 운영자 정보를 지어내지 않음
      await expect(page.locator("main")).not.toContainText("사업자등록번호");
    });
  }
});

test.describe("모바일", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("메뉴 열기/ESC 닫기와 포커스 복귀", async ({ page }) => {
    await page.goto("/");
    const btn = page.getByRole("button", { name: "메뉴 열기" });
    await expect(btn).toHaveAttribute("aria-expanded", "false");
    await btn.click();
    const panel = page.locator("#mobile-menu");
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("link", { name: "요금제" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
    await expect(page.getByRole("button", { name: "메뉴 열기" })).toBeFocused();
  });

  test("메뉴 링크로 이동하면 닫힘", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await page.locator("#mobile-menu").getByRole("link", { name: "요금제" }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.locator("#mobile-menu")).toBeHidden();
  });
});

for (const width of [360, 390, 1024, 1440]) {
  test(`${width}px 가로 overflow 없음`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test("키보드 탭 이동 시 focus-visible 표시", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.keyboard.press("Tab"); // skip link
  await expect(page.getByRole("link", { name: "본문 바로가기" })).toBeFocused();
  await page.keyboard.press("Tab");
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
  expect(outline).not.toBe("none");
});
