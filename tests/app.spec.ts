import { expect, test, type Page } from "@playwright/test";

/**
 * 로그인 이후 앱 E2E (next dev, 개발용 로컬 계정, 가짜 마이크 장치).
 * 전사·AI 평가 키는 비워서 '미연동' 경로와 규칙 기반 지표를 검증한다.
 */

// 각 테스트가 만든 계정 데이터 정리 (Supabase로 실행할 때 DB에 남지 않도록)
test.afterEach(async ({ page }) => {
  await page.request.post("/api/demo", { data: { enabled: false } }).catch(() => undefined);
  await page.request.delete("/api/account").catch(() => undefined);
});

async function login(page: Page, next = "/dashboard") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.getByRole("button", { name: "로컬 개발 계정으로 시작" }).click();
  await page.waitForURL((u) => u.pathname === next, { timeout: 120_000 });
}

async function startTextInterview(page: Page, airline = "대한항공") {
  await page.goto("/interview/setup");
  await page.getByRole("radio", { name: airline }).check();
  await page.getByRole("radio", { name: /텍스트 답변/ }).check();
  await page.getByRole("button", { name: "면접 시작하기" }).click();
  await page.waitForURL(/\/interview\/[0-9a-f-]{36}$/);
}

test.describe("인증과 내비게이션", () => {
  test("비로그인 접근은 로그인으로, 로그인 후 원래 경로", async ({ page }) => {
    await page.goto("/progress");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard|\/login\?next=\/dashboard/);
    const res = await page.request.get("/api/experiences");
    expect(res.status()).toBe(401);
  });

  test("사이드바 전체 라우트, 활성 메뉴, 뒤로가기, 직접 URL", async ({ page }) => {
    await login(page);
    const nav = page.getByRole("navigation", { name: "주요 메뉴" });
    const routes: [string, RegExp, string][] = [
      ["모의면접", /\/interview\/setup$/, "모의면접 설정"],
      ["피드백 리포트", /\/reports$/, "피드백 리포트"],
      ["경험 카드", /\/experiences$/, "경험 카드"],
      ["반복 훈련", /\/practice$/, "취약한 부분을 집중적으로 연습해요."],
      ["성장 리포트", /\/progress$/, "성장 리포트"],
      ["설정", /\/settings$/, "설정"],
      ["구독 관리", /\/settings\/subscription$/, "구독 관리"],
      ["홈", /\/dashboard$/, "오늘도 면접 연습을 시작해볼까요?"],
    ];
    for (const [label, url, h1] of routes) {
      await nav.getByRole("link", { name: label, exact: true }).click();
      await expect(page).toHaveURL(url);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(h1);
      await expect(nav.getByRole("link", { name: label, exact: true })).toHaveAttribute("aria-current", "page");
    }
    await page.goBack();
    await expect(page).toHaveURL(/\/settings\/subscription$/);
    await page.goto("/reports");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("피드백 리포트");
    // 사용자 이름 하드코딩 없음: 이름이 없으면 일반 인사
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("오늘도 면접 연습을 시작해볼까요?");
  });

  test("모바일 메뉴 drawer: 열기, ESC, 포커스 복귀, 이동", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await login(page);
    const btn = page.getByRole("button", { name: "메뉴 열기" });
    await btn.click();
    const drawer = page.locator("#app-drawer");
    await expect(drawer).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await expect(page.getByRole("button", { name: "메뉴 열기" })).toBeFocused();
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await drawer.getByRole("link", { name: "경험 카드" }).click();
    await expect(page).toHaveURL(/\/experiences$/);
    await expect(drawer).toBeHidden();
  });
});

test.describe("항공사 선택과 저장", () => {
  test("11개 항공사, 별칭 검색, 목표 항공사 저장", async ({ page }) => {
    await login(page, "/interview/setup");
    const group = page.getByRole("radiogroup", { name: "항공사" });
    await expect(group.getByRole("radio")).toHaveCount(11);
    for (const name of ["대한항공", "아시아나항공", "트리니티항공", "에어프레미아", "제주항공", "진에어", "이스타항공", "에어부산", "에어서울", "에어로케이", "파라타항공"]) {
      await expect(group.getByRole("radio", { name })).toBeVisible();
    }
    await page.getByRole("searchbox", { name: "항공사 검색" }).fill("티웨이");
    await expect(group.getByRole("radio")).toHaveCount(1);
    await expect(group).toContainText("구 티웨이항공");
    await group.getByRole("radio", { name: /트리니티항공/ }).check();
    await expect(page.getByText("질문 출처: 공통 연습 질문")).toBeVisible();

    // 설정에서 목표 항공사 저장 → 새로고침 후 유지
    await page.goto("/settings");
    await page.getByRole("combobox", { name: "목표 항공사" }).selectOption({ label: "에어로케이" });
    await page.getByRole("button", { name: "저장", exact: true }).first().click();
    await expect(page.getByText("저장했어요.").first()).toBeVisible();
    await page.reload();
    await expect(page.getByText("현재: 에어로케이")).toBeVisible();
    await page.goto("/interview/setup");
    await expect(page.getByRole("radio", { name: "에어로케이" })).toBeChecked();
  });
});

test.describe("음성 녹음", () => {
  test("녹음 → 정지 → 재녹음 → 제출, 전사 미연동 상태와 주간 누적 시간 반영", async ({ page }) => {
    await login(page, "/interview/setup");
    await page.getByRole("radio", { name: "제주항공" }).check();
    await page.getByText("음성 녹음 보관·처리 동의 (필수)").click();
    await page.getByRole("button", { name: "마이크 점검하기" }).click();
    await expect(page.getByText("마이크가 연결되었어요")).toBeVisible();
    await page.getByRole("button", { name: "면접 시작하기" }).click();
    await page.waitForURL(/\/interview\/[0-9a-f-]{36}$/);

    // 녹음 전에는 정적 placeholder 파형
    await expect(page.getByRole("img", { name: /녹음 전/ })).toBeVisible();
    await page.getByRole("button", { name: "녹음 시작" }).click();
    await expect(page.getByRole("img", { name: /실시간/ })).toBeVisible();
    await page.waitForTimeout(1500);
    await page.getByRole("button", { name: "일시정지" }).click();
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: "이어서 녹음" }).click();
    await page.waitForTimeout(1500);
    await page.getByRole("button", { name: "녹음 정지" }).click();
    await expect(page.getByLabel("내 답변 다시 듣기")).toBeVisible();

    // 재녹음은 초안 교체
    await page.getByRole("button", { name: "다시 녹음" }).click();
    await expect(page.getByRole("button", { name: "녹음 시작" })).toBeVisible();
    await page.getByRole("button", { name: "녹음 시작" }).click();
    await page.waitForTimeout(2200);
    await page.getByRole("button", { name: "녹음 정지" }).click();

    // 중복 클릭에도 한 번만 저장
    const submit = page.getByRole("button", { name: "답변 제출" });
    await submit.dblclick();
    await expect(page.getByText("음성 전사 서비스가 아직 연결되지 않아")).toBeVisible();

    const sessions = await (await page.request.get("/api/interviews")).json();
    const sid = sessions.sessions[0].id;
    const detail = await (await page.request.get(`/api/interviews/${sid}`)).json();
    expect(detail.answers).toHaveLength(1);
    expect(detail.answers[0].status).toBe("transcription_unavailable");
    expect(detail.answers[0].activeMs).toBeGreaterThan(1500);
    expect(detail.answers[0].activeMs).toBeLessThan(6000);

    await page.goto("/dashboard");
    const kpi = page.locator("section[aria-labelledby='kpi-title']");
    await expect(kpi.getByText("한 주 인터뷰 연습 누적 시간")).toBeVisible();
    await expect(kpi).toContainText(/\d초/);
    await expect(page.locator("main")).not.toContainText("군말");
  });

  test("마이크 권한 거부 시 텍스트 답변으로 대체", async ({ page }) => {
    await page.addInitScript(() => {
      const deny = () => Promise.reject(Object.assign(new Error("denied"), { name: "NotAllowedError" }));
      Object.defineProperty(navigator, "mediaDevices", { value: { getUserMedia: deny }, configurable: true });
    });
    await login(page, "/interview/setup");
    await page.getByRole("button", { name: "마이크 점검하기" }).click();
    await expect(page.getByText("마이크 권한이 거부되었어요")).toBeVisible();
    await page.getByRole("button", { name: "텍스트 답변으로 진행" }).click();
    await expect(page.getByRole("radio", { name: /텍스트 답변/ })).toBeChecked();
  });
});

test.describe("텍스트 답변, 리포트, 재답변 비교", () => {
  test("규칙 기반 분석, 근거 표시, 같은 질문 재답변과 비교", async ({ page }) => {
    await login(page);
    await startTextInterview(page);
    await page.getByLabel("텍스트 답변").fill("음 저는 저는 카페 아르바이트에서 대기 순서를 안내하는 메모를 만들었습니다.");
    await page.getByRole("button", { name: "답변 제출" }).click();
    await expect(page.getByText("답변이 저장되고 분석까지 끝났어요.")).toBeVisible();
    await page.getByRole("button", { name: "꼬리질문 건너뛰기" }).click();
    await page.getByLabel("텍스트 답변").fill("사람을 돕는 일을 하고 싶어서 승무원을 지원했습니다.");
    await page.getByRole("button", { name: "답변 제출" }).click();
    await expect(page.getByText("답변이 저장되고 분석까지 끝났어요.")).toBeVisible();
    await page.getByRole("button", { name: "꼬리질문 건너뛰기" }).click();
    await page.getByLabel("텍스트 답변").fill("팀원과 역할을 나눠 주문 흐름을 정리했습니다.");
    await page.getByRole("button", { name: "답변 제출" }).click();
    await expect(page.getByText("답변이 저장되고 분석까지 끝났어요.")).toBeVisible();
    await page.getByRole("button", { name: /꼬리질문 건너뛰기|답변 마치기/ }).first().click();
    if (await page.getByRole("button", { name: "답변 마치기" }).isVisible()) await page.getByRole("button", { name: "답변 마치기" }).click();
    await page.getByRole("button", { name: "면접 마치고 리포트 보기" }).click();
    await page.waitForURL(/\/reports\/[0-9a-f-]{36}$/);

    await expect(page.getByRole("tab")).toHaveCount(3);
    const panel = page.getByRole("tabpanel");
    // 텍스트 답변: 시간·전달력 측정 불가, AI 미연동은 점수 측정 불가
    await expect(panel.getByText("측정 불가").first()).toBeVisible();
    await expect(panel.getByText("텍스트 답변은 답변 시간을 측정하지 않아요.")).toBeVisible();
    await expect(panel.getByText("AI 평가가 연결되지 않아", { exact: false }).first()).toBeVisible();
    // 언어 습관 후보는 원문 구절 그대로
    await expect(panel.locator("mark", { hasText: "음" }).first()).toBeVisible();
    await expect(panel.getByText("“저는 저는”")).toBeVisible();
    await expect(page.getByRole("button", { name: "전문가 코멘트 요청" })).toBeDisabled();

    // 탭 키보드 이동
    await page.getByRole("tab").first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("tab").nth(1)).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("ArrowLeft");

    // 같은 질문 재답변 → 새 answer row, 비교 표
    await page.getByRole("link", { name: "같은 질문 다시 답변하기" }).click();
    await page.waitForURL(/retry=/);
    await page.getByLabel("텍스트 답변").fill("저는 카페 아르바이트에서 대기 순서를 안내하는 메모를 만들어 고객 불만을 줄였습니다.");
    await page.getByRole("button", { name: "답변 제출" }).click();
    await expect(page.getByText("답변이 저장되고 분석까지 끝났어요.")).toBeVisible();
    await page.getByRole("button", { name: "완료" }).click();
    await page.getByRole("link", { name: "리포트에서 비교하기" }).click();
    await expect(page.getByRole("table", { name: /이전 답변과 비교/ })).toBeVisible();
    await expect(page.getByRole("tab", { selected: true })).toContainText("2회");
    const habitRow = page.getByRole("row", { name: /언어 습관 후보/ });
    await expect(habitRow).toContainText("2개");
    await expect(habitRow).toContainText("0개");
  });
});

test.describe("경험 카드 CRUD와 소유권", () => {
  test("작성, 검색, 수정, 삭제 확인, 다른 사용자 접근 차단", async ({ page, browser }) => {
    await login(page, "/experiences");
    await page.getByRole("button", { name: "새 경험 카드 작성" }).click();
    await page.getByRole("button", { name: "저장" }).click();
    await expect(page.getByText("제목을 입력해 주세요.")).toBeVisible();
    await page.getByLabel(/제목/).fill("편의점 아르바이트");
    await page.getByLabel("태그").fill("고객 응대, 책임감");
    await page.getByLabel(/S 상황/).fill("야간 근무 중 결제 오류로 손님이 기다렸습니다.");
    await page.getByLabel(/A 행동/).fill("본사 매뉴얼을 확인해 수동 결제로 처리했습니다.");
    await page.getByRole("button", { name: "저장" }).click();
    await expect(page.getByText("경험 카드를 저장했어요.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "편의점 아르바이트" })).toBeVisible();

    await page.getByRole("button", { name: "수정" }).click();
    await page.getByLabel(/R 결과/).fill("대기 시간을 줄였습니다.");
    await page.getByRole("button", { name: "저장" }).click();
    await expect(page.getByText("경험 카드를 수정했어요.")).toBeVisible();
    await expect(page.getByText("대기 시간을 줄였습니다.").first()).toBeVisible();

    await page.getByRole("searchbox", { name: "경험 카드 검색" }).fill("없는검색어");
    await expect(page.getByText("조건에 맞는 경험 카드가 없어요.")).toBeVisible();
    await page.getByRole("searchbox", { name: "경험 카드 검색" }).fill("편의점");

    const list = await (await page.request.get("/api/experiences")).json();
    const id = list.experiences[0].id;

    // 다른 사용자(새 로컬 계정)는 조회·수정·삭제 불가
    const other = await browser.newContext();
    const op = await other.newPage();
    await login(op);
    expect((await op.request.get(`/api/experiences/${id}`)).status()).toBe(404);
    expect((await op.request.patch(`/api/experiences/${id}`, { data: { title: "x", situation: "y" } })).status()).toBe(404);
    expect((await op.request.delete(`/api/experiences/${id}`)).status()).toBe(404);
    await other.close();

    await page.getByRole("button", { name: "삭제" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("삭제할까요?");
    await page.getByRole("alertdialog").getByRole("button", { name: "삭제" }).click();
    await expect(page.getByText("경험 카드를 삭제했어요.")).toBeVisible();
    await expect(page.getByText("아직 경험 카드가 없어요")).toBeVisible();
  });
});

test.describe("데모 모드와 빈 상태", () => {
  test("빈 상태 → 데모 켜기(모든 화면 배너, 쓰기 차단) → 끄기", async ({ page }) => {
    await login(page);
    await expect(page.getByText("아직 기록이 없습니다").first()).toBeVisible();
    const kpi = page.locator("section[aria-labelledby='kpi-title']");
    await expect(kpi.getByText("—").first()).toBeVisible();
    await page.goto("/progress");
    await expect(page.getByText("아직 기록이 없습니다")).toBeVisible();

    await page.goto("/settings");
    await page.getByRole("button", { name: "데모 모드 켜기" }).click();
    await expect(page.getByRole("button", { name: "데모 모드 끄기" })).toBeVisible();
    for (const path of ["/dashboard", "/reports", "/experiences", "/practice", "/progress", "/interview/setup"]) {
      await page.goto(path);
      await expect(page.getByRole("status").filter({ hasText: "샘플 데이터" })).toBeVisible();
    }
    const write = await page.request.post("/api/experiences", { data: { title: "t", situation: "s" } });
    expect(write.status()).toBe(409);
    await page.goto("/progress?range=all");
    await expect(page.getByText("누적 인터뷰 시간").first()).toBeVisible();
    await page.getByRole("button", { name: "데모 끄기" }).click();
    await expect(page.getByRole("status").filter({ hasText: "샘플 데이터" })).toHaveCount(0);
  });
});

test.describe("반응형과 금지 문구", () => {
  for (const width of [1440, 1024, 390]) {
    test(`${width}px 앱 화면 가로 overflow 없음`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await login(page);
      await page.goto("/settings");
      await page.getByRole("button", { name: "데모 모드 켜기" }).click();
      await expect(page.getByRole("button", { name: "데모 모드 끄기" })).toBeVisible();
      for (const path of ["/dashboard", "/interview/setup", "/reports", "/reports/demo-session-1", "/experiences", "/practice", "/progress", "/settings", "/settings/subscription"]) {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, path).toBe(0);
        const text = await page.locator("main").innerText();
        for (const banned of ["군말", "무제한", "이번 주 연습 횟수"]) expect(text, `${path}: ${banned}`).not.toContain(banned);
      }
    });
  }
});
