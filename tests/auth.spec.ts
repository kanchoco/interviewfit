import { readFileSync } from "fs";
import { expect, test, type Page } from "@playwright/test";

/**
 * 회원가입·로그인·로그아웃·접근 권한 E2E (next dev + 테스트 전용 파일 DB)
 */
const PASSWORD = "Practice#2026";
const NOT_FOUND = "찾을 수 없는 기록이에요.";
const uid = () => `au${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`.slice(0, 20);

async function signupApi(page: Page, id = uid()) {
  const res = await page.request.post("/api/auth/signup", {
    data: { email: `${id}@example.com`, username: id, password: PASSWORD, passwordConfirm: PASSWORD, consents: { terms: true, privacy_collection: true, marketing: false } },
  });
  expect(res.status(), await res.text()).toBe(201);
  return id;
}

test.describe("회원가입", () => {
  test("랜딩 → 1단계 검증 → 약관 열람 → 필수만 동의 → 완료 → 빈 대시보드 → 로그아웃", async ({ page }) => {
    const existing = await signupApi(page);
    await page.request.post("/api/auth/logout");

    await page.goto("/");
    await page.locator('main a[href="/signup"]').first().click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(page.getByRole("heading", { level: 1, name: "회원가입" })).toBeVisible();
    await expect(page.getByRole("list", { name: "회원가입 단계" }).getByRole("listitem").first()).toHaveAttribute("aria-current", "step");

    const email = page.getByLabel("이메일", { exact: true });
    const username = page.getByLabel(/^아이디/);
    const pw = page.getByLabel(/^비밀번호 \(/);
    const pw2 = page.getByLabel("비밀번호 확인");

    // 잘못된 형식
    await email.fill("not-an-email");
    await username.fill("ab");
    await pw.fill("0000");
    await pw2.fill("00000");
    await page.getByRole("button", { name: "다음" }).click();
    await expect(page.getByText("이메일 형식을 확인해 주세요.")).toBeVisible();
    await expect(page.getByText("아이디는 영문 소문자와 숫자로 4~20자까지 입력해 주세요.")).toBeVisible();
    await expect(page.getByText("영문, 숫자, 특수문자를 모두 포함해 8자 이상 입력해 주세요.")).toBeVisible();
    await expect(page.getByText("비밀번호가 일치하지 않아요.")).toBeVisible();

    // 발표용 계정 아이디는 일반 가입에서 예약됨 (서버 확인)
    await email.fill(`${uid()}@example.com`);
    await username.fill("testuser01");
    await pw.fill(PASSWORD);
    await pw2.fill(PASSWORD);
    await page.getByRole("button", { name: "다음" }).click();
    await expect(page.getByText("사용할 수 없는 아이디예요.")).toBeVisible();

    // 중복 계정 (서버 확인)
    const id = uid();
    await email.fill(`${existing}@example.com`);
    await username.fill(existing);
    await pw.fill(PASSWORD);
    await pw2.fill(PASSWORD);
    await page.getByRole("button", { name: "다음" }).click();
    await expect(page.getByText("이미 가입된 이메일이에요.")).toBeVisible();
    await expect(page.getByText("이미 사용 중인 아이디예요.")).toBeVisible();

    // 비밀번호 표시 토글
    await page.getByRole("button", { name: "비밀번호 표시" }).first().click();
    await expect(pw).toHaveAttribute("type", "text");
    await page.getByRole("button", { name: "비밀번호 숨기기" }).first().click();
    await expect(pw).toHaveAttribute("type", "password");

    await email.fill(`${id}@example.com`);
    await username.fill(id);
    await page.getByRole("button", { name: "다음" }).click();

    // 2단계
    await expect(page.getByRole("heading", { name: "약관 동의" })).toBeVisible();
    const all = page.getByRole("checkbox", { name: /아래 약관에 모두 동의합니다/ });
    await expect(all).not.toBeChecked();
    await page.getByRole("button", { name: "가입하기" }).click();
    await expect(page.locator("#consent-error")).toContainText("필수 약관에 동의해 주세요.");

    // 상세 보기 dialog: 위탁 안내(체크 없음), 이용약관에서 '동의'
    await page.getByRole("button", { name: "개인정보 처리 위탁 안내 자세히 보기" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("필수 동의로 받지 않습니다");
    await expect(dialog.getByRole("button", { name: "동의" })).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.getByRole("button", { name: "서비스 이용약관 동의 자세히 보기" }).click();
    await expect(dialog).toContainText("합격을 보장하지 않습니다");
    await dialog.getByRole("button", { name: "동의" }).click();
    await expect(page.getByRole("checkbox", { name: /서비스 이용약관 동의/ })).toBeChecked();
    await page.getByRole("checkbox", { name: /개인정보 수집 및 이용 동의/ }).check();
    await expect(page.getByRole("checkbox", { name: /마케팅 정보 수신 동의/ })).not.toBeChecked();

    // 이전으로 돌아가도 입력값 유지 (메모리)
    await page.getByRole("button", { name: "이전" }).click();
    await expect(username).toHaveValue(id);
    await page.getByRole("button", { name: "다음" }).click();
    await page.getByRole("button", { name: "가입하기" }).click();

    // 3단계
    await expect(page.getByRole("heading", { name: "회원가입이 완료되었습니다!" })).toBeVisible();
    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
    expect(stored).not.toContain(PASSWORD);
    await page.getByRole("link", { name: "시작하기" }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText("아직 기록이 없습니다").first()).toBeVisible();

    // 설정: 계정 정보와 선택 동의(마케팅 미동의)
    await page.goto("/settings");
    await expect(page.getByText(id, { exact: true })).toBeVisible();
    await expect(page.getByRole("switch", { name: "마케팅 정보 수신 동의" })).toHaveAttribute("aria-checked", "false");

    // 로그아웃: 서버 세션 폐기
    const cookie = (await page.context().cookies()).find((c) => c.name === "if_session")!;
    expect(cookie.httpOnly).toBe(true);
    expect(cookie.sameSite).toBe("Lax");
    await page.getByRole("button", { name: /계정 메뉴|님/ }).first().click();
    await page.getByRole("menuitem", { name: "로그아웃" }).click();
    await expect(page).toHaveURL(/\/$/);
    expect((await page.request.get("/api/experiences")).status()).toBe(401);
    // 이전 쿠키를 다시 넣어도 서버에서 폐기되어 401
    await page.context().addCookies([{ ...cookie }]);
    expect((await page.request.get("/api/experiences")).status()).toBe(401);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("서버 검증: 필수 동의 누락, 약한 비밀번호, 중복은 거부", async ({ request }) => {
    const id = uid();
    const base = { email: `${id}@example.com`, username: id, password: PASSWORD, passwordConfirm: PASSWORD };
    expect((await request.post("/api/auth/signup", { data: { ...base, consents: { terms: true } } })).status()).toBe(400);
    expect((await request.post("/api/auth/signup", { data: { ...base, password: "0000", passwordConfirm: "0000", consents: { terms: true, privacy_collection: true } } })).status()).toBe(400);
    expect((await request.post("/api/auth/signup", { data: { ...base, username: "testuser01", consents: { terms: true, privacy_collection: true } } })).status()).toBe(400);
    expect((await request.post("/api/auth/signup", { data: { ...base, consents: { terms: true, privacy_collection: true } } })).status()).toBe(201);
    // 저장된 비밀번호는 scrypt 해시, 동의 버전·시각·선택 결과 저장 (파일 DB로 실행할 때만 확인)
    if (process.env.TEST_BACKEND !== "supabase") {
      const db = JSON.parse(readFileSync(".data-test/db.json", "utf8"));
      const user = db.users.find((u: { username: string }) => u.username === id);
      expect(user.passwordHash).toMatch(/^scrypt\$32768\$8\$1\$/);
      expect(JSON.stringify(db)).not.toContain(PASSWORD);
      const consents = db.accountConsents.filter((c: { userId: string }) => c.userId === user.id);
      expect(consents.map((c: { purpose: string; agreed: boolean }) => `${c.purpose}:${c.agreed}`).sort()).toEqual(["marketing:false", "privacy_collection:true", "terms:true"]);
      expect(consents.every((c: { version: string; decidedAt: string }) => c.version === "draft-2026-12-06" && !!c.decidedAt)).toBe(true);
    }
    const dup = await request.post("/api/auth/signup", { data: { ...base, email: `x${id}@example.com`, consents: { terms: true, privacy_collection: true } } });
    expect(dup.status()).toBe(409);
    expect((await dup.json()).error.fields.username).toBe("이미 사용 중인 아이디예요.");
    // 다른 출처에서 온 상태 변경 요청 차단 (CSRF)
    const cross = await request.post("/api/auth/login", { headers: { Origin: "https://evil.example" }, data: { loginId: id, password: PASSWORD } });
    expect(cross.status()).toBe(403);
  });
});

test.describe("로그인", () => {
  test("아이디·이메일 로그인, 실패 안내, 상태 유지, 시도 제한", async ({ page, browser }) => {
    const id = await signupApi(page);
    await page.request.post("/api/auth/logout");

    await page.goto("/login?next=/reports");
    await expect(page.getByRole("checkbox", { name: "로그인 상태 유지" })).not.toBeChecked();
    await page.getByLabel("이메일 또는 아이디").fill(id);
    await page.getByLabel("비밀번호", { exact: true }).fill("Wrong#2026x");
    await page.getByRole("button", { name: "로그인", exact: true }).click();
    await expect(page.locator("#login-error")).toHaveText("아이디(이메일) 또는 비밀번호를 확인해 주세요.");

    // 없는 계정도 같은 문구 (계정 존재 여부 비노출)
    await page.getByLabel("이메일 또는 아이디").fill("nobody9999");
    await page.getByLabel("비밀번호", { exact: true }).fill("Wrong#2026x");
    await page.getByRole("button", { name: "로그인", exact: true }).click();
    await expect(page.locator("#login-error")).toHaveText("아이디(이메일) 또는 비밀번호를 확인해 주세요.");

    // 이메일 + 상태 유지 → 안전한 내부 경로로 이동
    await page.getByLabel("이메일 또는 아이디").fill(`${id.toUpperCase()}@EXAMPLE.COM`);
    await page.getByLabel("비밀번호", { exact: true }).fill(PASSWORD);
    await page.getByRole("checkbox", { name: "로그인 상태 유지" }).check();
    await page.getByRole("button", { name: "로그인", exact: true }).click();
    await page.waitForURL((u) => u.pathname === "/reports");
    const cookie = (await page.context().cookies()).find((c) => c.name === "if_session")!;
    expect(cookie.expires).toBeGreaterThan(Date.now() / 1000 + 20 * 24 * 3600);

    // 외부 returnTo는 무시
    const other = await browser.newContext();
    const op = await other.newPage();
    const r = await op.request.post("/api/auth/login", { data: { loginId: id, password: PASSWORD, next: "//evil.example" } });
    expect((await r.json()).next).toBe("/dashboard");
    // 상태 유지 OFF는 브라우저 세션 쿠키
    const c2 = (await other.cookies()).find((c) => c.name === "if_session")!;
    expect(c2.expires).toBe(-1);
    await other.close();

    // 같은 아이디로 5회 실패하면 잠시 차단 (맞는 비밀번호도 대기)
    const lockId = await signupApi(page);
    for (let i = 0; i < 5; i++) {
      const res = await page.request.post("/api/auth/login", { data: { loginId: lockId, password: `Bad#${i}xxxx` } });
      expect(res.status()).toBe(401);
    }
    const limited = await page.request.post("/api/auth/login", { data: { loginId: lockId, password: PASSWORD } });
    expect(limited.status()).toBe(429);
  });

  test("로그인 화면에 발표용 계정 정보 없음 (렌더·번들)", async ({ page }) => {
    const secret = process.env.DEMO_TEST_PASSWORD!;
    const scripts: string[] = [];
    page.on("response", async (res) => {
      if (res.url().includes("/_next/") && res.url().endsWith(".js")) scripts.push(await res.text().catch(() => ""));
    });
    await page.goto("/login");
    await expect(page.getByRole("heading", { level: 1, name: "로그인" })).toBeVisible();
    const html = await page.content();
    for (const banned of ["testuser01", "테스트 계정", "데모", "자동 로그인", "example.invalid"]) expect(html).not.toContain(banned);
    expect(html).not.toContain(secret);
    expect(scripts.length).toBeGreaterThan(0);
    for (const js of scripts) {
      expect(js).not.toContain(secret);
      expect(js).not.toContain("testuser01");
    }
  });

  test("비밀번호 찾기·재설정은 준비 중 (가짜 발송 없음)", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "비밀번호 찾기" }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await expect(page.getByText("기능 준비 중이에요.")).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
    await page.goto("/reset-password?token=anything");
    await expect(page.getByText("이 주소로는 비밀번호를 바꿀 수 없어요.")).toBeVisible();
  });
});

test.describe("접근 권한", () => {
  test("다른 회원의 면접 기록 URL·API는 404, 비로그인은 401", async ({ page, browser }) => {
    await signupApi(page);
    await page.goto("/interview/setup");
    await page.getByRole("radio", { name: "대한항공" }).check();
    await page.getByRole("radio", { name: /텍스트 답변/ }).check();
    await page.getByRole("button", { name: "면접 시작하기" }).click();
    await page.waitForURL(/\/interview\/[0-9a-f-]{36}$/);
    const sessionId = page.url().split("/").pop()!;

    const other = await browser.newContext();
    const op = await other.newPage();
    await signupApi(op);
    expect((await op.request.get(`/api/interviews/${sessionId}`)).status()).toBe(404);
    // 페이지는 스트리밍(loading.tsx) 때문에 상태 코드 대신 화면으로 확인
    await op.goto(`/reports/${sessionId}`);
    await expect(op.getByText(NOT_FOUND)).toBeVisible();
    await expect(op.getByRole("heading", { name: "피드백 리포트" })).toHaveCount(0);
    await other.close();

    const anon = await browser.newContext();
    expect((await anon.request.get(`/api/interviews/${sessionId}`)).status()).toBe(401);
    await anon.close();
    await page.request.delete("/api/account?scope=account");
  });

  test("회원 탈퇴: 계정 삭제 후 같은 비밀번호로 로그인 불가", async ({ page }) => {
    const id = await signupApi(page);
    await page.goto("/settings");
    await page.getByRole("textbox", { name: /탈퇴/ }).fill("탈퇴");
    await page.getByRole("button", { name: "회원 탈퇴" }).click();
    await expect(page).toHaveURL(/\/$/);
    const r = await page.request.post("/api/auth/login", { data: { loginId: id, password: PASSWORD } });
    expect(r.status()).toBe(401);
  });
});
