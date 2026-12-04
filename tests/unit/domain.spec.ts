import { expect, test } from "@playwright/test";
import { enabledAirlines, matchedAlias, searchAirlines } from "@/config/airlines";
import { pickQuestions, resolveQuestion } from "@/content/questions";
import { countedHabits, detectHabits, locateQuote, sanitizeModelEvaluation, totalScore } from "@/domain/evaluation";
import { parseExperienceInput } from "@/domain/experience";
import { findWeaknesses } from "@/domain/insights";
import type { Answer } from "@/domain/interview";
import { classifyAnswerDuration, formatDuration, kstWeekStart, speakingRate, weeklyVoiceDuration } from "@/domain/metrics";

const ans = (p: Partial<Answer> & Pick<Answer, "id" | "submittedAt">): Answer => ({
  sessionId: "s",
  userId: "u",
  questionId: "q",
  attempt: 1,
  parentAnswerId: null,
  mode: "voice",
  activeMs: 30_000,
  durationSource: "client_clamped",
  audioKey: null,
  audioMime: null,
  transcript: null,
  transcriptSource: null,
  segments: null,
  status: "uploaded",
  error: null,
  idempotencyKey: p.id,
  ...p,
});

test.describe("주간 인터뷰 연습 누적 시간 (Asia/Seoul)", () => {
  // 2026-12-07(월) 00:00 KST = 2026-12-06T15:00:00Z
  const monday = new Date("2026-12-06T15:00:00Z");

  test("주 시작은 KST 월요일 00:00", () => {
    expect(kstWeekStart(new Date("2026-12-09T03:00:00Z")).toISOString()).toBe(monday.toISOString());
    // 일요일 23:59 KST는 이전 주
    expect(kstWeekStart(new Date("2026-12-06T14:59:00Z")).toISOString()).toBe("2026-11-29T15:00:00.000Z");
  });

  test("월요일 경계: 일요일 23:59 제출은 이번 주에서 제외, 월요일 00:00 제출은 포함", () => {
    const now = new Date("2026-12-07T03:00:00Z");
    const r = weeklyVoiceDuration(
      [ans({ id: "sun", submittedAt: "2026-12-06T14:59:59Z", activeMs: 50_000 }), ans({ id: "mon", submittedAt: "2026-12-06T15:00:00Z", activeMs: 40_000 })],
      now,
    );
    expect(r.currentMs).toBe(40_000);
  });

  test("텍스트 답변, 0/빈 값, 중복 ID 제외 / 재답변 포함 / 상한 적용", () => {
    const now = new Date("2026-12-09T03:00:00Z");
    const r = weeklyVoiceDuration(
      [
        ans({ id: "a", submittedAt: "2026-12-08T01:00:00Z", activeMs: 45_000 }),
        ans({ id: "a", submittedAt: "2026-12-08T01:00:00Z", activeMs: 45_000 }), // 중복
        ans({ id: "retry", submittedAt: "2026-12-08T02:00:00Z", activeMs: 52_000, attempt: 2, parentAnswerId: "a" }),
        ans({ id: "text", submittedAt: "2026-12-08T02:00:00Z", mode: "text", activeMs: null }),
        ans({ id: "zero", submittedAt: "2026-12-08T02:00:00Z", activeMs: 0 }),
        ans({ id: "null", submittedAt: "2026-12-08T02:00:00Z", activeMs: null }),
        ans({ id: "huge", submittedAt: "2026-12-08T03:00:00Z", activeMs: 999_000 }),
      ],
      now,
    );
    expect(r.currentMs).toBe(45_000 + 52_000 + 120_000);
    expect(r.answerCount).toBe(3);
  });

  test("일시정지는 activeMs에 포함되지 않으므로 합산은 활성 녹음 시간만", () => {
    // 클라이언트는 일시정지 구간을 제외한 activeMs만 보낸다: 20초 녹음 + 30초 정지 + 25초 녹음
    const r = weeklyVoiceDuration([ans({ id: "p", submittedAt: "2026-12-08T01:00:00Z", activeMs: 45_000 })], new Date("2026-12-08T02:00:00Z"));
    expect(r.currentMs).toBe(45_000);
  });

  test("지난주 같은 기간 비교: 지난주 기록 없으면 null", () => {
    const now = new Date("2026-12-09T03:00:00Z"); // 수요일 12:00 KST
    expect(weeklyVoiceDuration([ans({ id: "x", submittedAt: "2026-12-08T01:00:00Z" })], now).previousSamePeriodMs).toBeNull();
    const r = weeklyVoiceDuration(
      [
        ans({ id: "lastMon", submittedAt: "2026-12-01T01:00:00Z", activeMs: 10_000 }), // 지난주 월
        ans({ id: "lastThu", submittedAt: "2026-12-03T05:00:00Z", activeMs: 99_000 }), // 지난주 목 (같은 기간 밖)
      ],
      now,
    );
    expect(r.previousSamePeriodMs).toBe(10_000);
    expect(r.currentMs).toBe(0);
  });
});

test.describe("답변 시간 판정 (40~60초 권장)", () => {
  test("39/40/60/61초와 음성 없음", () => {
    expect(classifyAnswerDuration(39_000)).toBe("short");
    expect(classifyAnswerDuration(39_999)).toBe("short");
    expect(classifyAnswerDuration(40_000)).toBe("recommended");
    expect(classifyAnswerDuration(60_000)).toBe("recommended");
    expect(classifyAnswerDuration(60_999)).toBe("recommended");
    expect(classifyAnswerDuration(61_000)).toBe("long");
    expect(classifyAnswerDuration(null)).toBe("unmeasurable");
    expect(classifyAnswerDuration(0)).toBe("unmeasurable");
  });
  test("분·초 포맷", () => {
    expect(formatDuration(45_900)).toBe("45초");
    expect(formatDuration(185_000)).toBe("3분 05초");
    expect(formatDuration(null)).toBe("—");
  });
  test("말하기 속도: 공백·문장부호 제외 글자 / 활성 분", () => {
    expect(speakingRate("안녕 하세요. 저는!", 60_000)).toEqual({ charsPerMin: 7, chars: 7 });
    expect(speakingRate(null, 60_000)).toBeNull();
    expect(speakingRate("짧음", 1000)).toBeNull();
  });
});

test.describe("불필요한 언어 습관", () => {
  test("독립된 '음', '어'는 후보, 지시어 '그 경험'은 제외", () => {
    const h = detectHabits("음 저는 그 경험에서 어 많이 배웠습니다.");
    expect(h.map((x) => x.quote)).toEqual(["음", "어"]);
    expect(h.every((x) => x.kind === "filler" && x.confidence === "high")).toBe(true);
  });
  test("머뭇거림이 붙은 '그...'는 보통 확신도, 반복 어절 감지", () => {
    const h = detectHabits("그... 저는 저는 열심히 했습니다");
    expect(h.find((x) => x.quote === "그")?.confidence).toBe("medium");
    expect(h.find((x) => x.kind === "repetition")?.quote).toBe("저는 저는");
  });
  test("맥락 의존 부사는 낮은 확신도로 집계에서 제외", () => {
    const h = detectHabits("이제 약간 긴장했지만 끝까지 말했습니다");
    expect(h.length).toBe(2);
    expect(countedHabits(h).length).toBe(0);
  });
  test("후보 위치는 원문과 일치", () => {
    const t = "네, 음 그러니까 제가 했습니다";
    for (const x of detectHabits(t)) expect(t.slice(x.startChar, x.startChar + x.quote.length)).toBe(x.quote);
  });
});

test.describe("평가 결과 검증", () => {
  const transcript = "저는 카페에서 대기 순서를 안내했습니다. 그 결과 불만이 줄었습니다.";
  test("원문에 없는 근거 구절은 버리고, 범위 밖 점수는 null", () => {
    const out = sanitizeModelEvaluation(
      {
        dimensions: [
          { key: "structure", score: 80, reason: "ok", evidence: ["대기 순서를 안내했습니다", "고객 만족도 30% 상승"] },
          { key: "content", score: 140, reason: "x", evidence: [] },
        ],
        strengths: ["a"],
        improvements: [],
        revisionExample: null,
      },
      transcript,
    );
    expect(out.dimensions[0].evidence).toHaveLength(1);
    expect(transcript.slice(out.dimensions[0].evidence[0].startChar, out.dimensions[0].evidence[0].endChar)).toBe("대기 순서를 안내했습니다");
    expect(out.dimensions[1].score).toBeNull();
    expect(out.dimensions[2].score).toBeNull(); // 누락
    expect(out.issues.length).toBeGreaterThan(0);
  });
  test("공백 차이를 허용한 근거 위치 찾기", () => {
    expect(locateQuote(transcript, "대기  순서를 안내했습니다")?.quote).toBe("대기 순서를 안내했습니다");
    expect(locateQuote(transcript, "없는 문장")).toBeNull();
  });
  test("총점: 측정 불가 항목이 있으면 null", () => {
    const w = { structure: 1, content: 1, delivery: 1 };
    expect(totalScore([{ key: "structure", score: 80, reason: "", evidence: [] }, { key: "content", score: 70, reason: "", evidence: [] }, { key: "delivery", score: 60, reason: "", evidence: [] }], w)).toBe(70);
    expect(totalScore([{ key: "structure", score: 80, reason: "", evidence: [] }, { key: "content", score: null, reason: "", evidence: [] }, { key: "delivery", score: 60, reason: "", evidence: [] }], w)).toBeNull();
  });
});

test.describe("항공사", () => {
  test("11개 항공사, 순서와 이름", () => {
    expect(enabledAirlines.map((a) => a.name)).toEqual([
      "대한항공",
      "아시아나항공",
      "트리니티항공",
      "에어프레미아",
      "제주항공",
      "진에어",
      "이스타항공",
      "에어부산",
      "에어서울",
      "에어로케이",
      "파라타항공",
    ]);
  });
  test("검색 alias: 티웨이 → 트리니티항공", () => {
    const r = searchAirlines("티웨이");
    expect(r.map((a) => a.name)).toEqual(["트리니티항공"]);
    expect(matchedAlias(r[0], "티웨이")).toBe("티웨이항공");
    expect(searchAirlines("에어").length).toBe(5);
  });
  test("검수 질문이 없으면 공통 연습 질문, 질문 metadata의 항공사와 일치", () => {
    for (const a of enabledAirlines) {
      const qs = pickQuestions(a.id, "basic", 3, 1);
      expect(qs).toHaveLength(3);
      expect(qs.every((q) => q.airlineId === null || q.airlineId === a.id)).toBe(true);
      expect(qs[0].id).toBe("b-intro-1");
    }
    expect(resolveQuestion("b-intro-1-f")?.parentId).toBe("b-intro-1");
  });
});

test.describe("경험 카드 입력 검증", () => {
  test("제목과 STAR 하나 이상 필수, 길이 제한, 태그 정리", () => {
    expect(Object.keys(parseExperienceInput({}).errors).sort()).toEqual(["star", "title"]);
    const { value, errors } = parseExperienceInput({ title: "  카페  ", situation: "x".repeat(900), tags: "#고객, 고객, 팀워크" });
    expect(errors).toEqual({});
    expect(value.title).toBe("카페");
    expect(value.situation.length).toBe(600);
    expect(value.tags).toEqual(["고객", "팀워크"]);
  });
});

test.describe("취약점", () => {
  test("권장 시간 이탈과 언어 습관을 근거로 추천", () => {
    const a1 = ans({ id: "1", questionId: "b-mot-1", submittedAt: "2026-12-08T01:00:00Z", activeMs: 30_000 });
    const w = findWeaknesses([
      {
        answer: a1,
        evaluation: {
          rubricVersion: "practice-0.1",
          modelVersion: "rules-only",
          evaluatedAt: "",
          dimensions: [],
          strengths: [],
          improvements: [],
          habits: detectHabits("음 저는"),
          revisionExample: null,
          limitations: [],
          expertReview: "not_requested",
        },
      },
    ]);
    expect(w.map((x) => x.key).sort()).toEqual(["duration", "habit"]);
    expect(w[0].target.id).toBe("1");
  });
});
