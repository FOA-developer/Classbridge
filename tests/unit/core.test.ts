import { describe, expect, it } from "vitest";
import { updateMastery, statusFor } from "@/lib/progress/mastery";
import { recommendNext } from "@/lib/progress/recommend";
import { currentPlan, entitlementsFor, isTopicLocked, subscriptionTier } from "@/lib/entitlements";
import { generateJoinCode, isWellFormedJoinCode, normalizeJoinCode } from "@/lib/join-code";
import { formatPrice, currencyForCountry } from "@/lib/money";
import { validateLesson } from "@/lib/lesson";
import { SAMPLE_LESSONS } from "@/lib/curriculum/sample-lessons";
import { checkChildInput, isSafeOutput } from "@/lib/ai/safety";
import { t, DICTIONARIES } from "@/lib/i18n/messages";
import { LEVELS, TOPIC_BANK, PLAN_PRICES, PLANS } from "@/lib/curriculum/seed-data";

describe("mastery", () => {
  it("first attempt sets the score directly", () => {
    expect(updateMastery(null, 4, 5)).toEqual({ score: 0.8, attempts: 1, status: "mastered" });
  });
  it("weights recent attempts more", () => {
    const m1 = updateMastery(null, 1, 5); // 0.2
    expect(m1.status).toBe("needs_practice");
    const m2 = updateMastery(m1, 5, 5); // 0.6*1 + 0.4*0.2 = 0.68
    expect(m2.score).toBeCloseTo(0.68);
    expect(m2.status).toBe("learning");
  });
  it("status thresholds", () => {
    expect(statusFor(0, 0)).toBe("new");
    expect(statusFor(0.49, 1)).toBe("needs_practice");
    expect(statusFor(0.5, 1)).toBe("learning");
    expect(statusFor(0.8, 1)).toBe("mastered");
  });
});

describe("recommendations", () => {
  const topics = [
    { id: "a", subject_id: "math", sort: 0, locked: false },
    { id: "b", subject_id: "math", sort: 1, locked: false },
    { id: "c", subject_id: "math", sort: 2, locked: false },
    { id: "d", subject_id: "math", sort: 3, locked: true },
  ];
  it("adaptive puts needs-practice first", () => {
    const r = recommendNext(topics, [{ topic_id: "a", status: "mastered" }, { topic_id: "c", status: "needs_practice" }], true);
    expect(r[0]).toEqual({ topicId: "c", reason: "needs_practice" });
    expect(r.map((x) => x.topicId)).not.toContain("a");
    expect(r.map((x) => x.topicId)).not.toContain("d");
  });
  it("non-adaptive (Free) follows curriculum order", () => {
    const r = recommendNext(topics, [{ topic_id: "c", status: "needs_practice" }], false);
    expect(r.map((x) => x.topicId)).toEqual(["a", "b", "c"]);
  });
});

describe("entitlements", () => {
  it("multilingual support is on every plan, including Free", () => {
    for (const tier of ["free", "premium"] as const) expect(entitlementsFor(tier).allLanguages).toBe(true);
  });
  it("free locks topics beyond the free allowance, never teacher topics", () => {
    const free = entitlementsFor("free");
    expect(isTopicLocked(free, 0)).toBe(false);
    expect(isTopicLocked(free, 1)).toBe(false);
    expect(isTopicLocked(free, 2)).toBe(true);
    expect(isTopicLocked(free, 5, "teacher")).toBe(false);
    expect(isTopicLocked(entitlementsFor("premium"), 99)).toBe(false);
    expect(free.aiDailyLimit).toBe(3);
    expect(free.offlineDownloads).toBe(true);
  });
  it("tier from subscription respects expiry; no subscription means Free", () => {
    const future = new Date(Date.now() + 86400000).toISOString();
    const past = new Date(Date.now() - 86400000).toISOString();
    for (const code of ["individual", "family", "school"]) {
      expect(subscriptionTier({ status: "active", current_period_end: future, plan_code: code })).toBe("premium");
    }
    expect(subscriptionTier({ status: "active", current_period_end: past, plan_code: "family" })).toBe("free");
    expect(subscriptionTier({ status: "cancelled", current_period_end: future, plan_code: "family" })).toBe("free");
    expect(subscriptionTier(null)).toBe("free");
  });
  it("current plan falls back to Free", () => {
    const past = new Date(Date.now() - 86400000).toISOString();
    expect(currentPlan(null).code).toBe("free");
    expect(currentPlan({ status: "active", current_period_end: past, plan_code: "family" }).code).toBe("free");
  });
  it("plan lineup is Free, Individual, Family, School (no Basic)", () => {
    expect(PLANS.map((p) => p.code)).toEqual(["free", "individual", "family", "school"]);
    expect(PLANS.find((p) => p.code === "school")?.audience).toBe("teacher");
  });
});

describe("join codes", () => {
  it("generates well-formed codes without look-alike characters", () => {
    for (let i = 0; i < 200; i++) {
      const c = generateJoinCode();
      expect(isWellFormedJoinCode(c)).toBe(true);
      expect(c).not.toMatch(/[01OIL]/);
    }
  });
  it("normalizes user input", () => {
    expect(normalizeJoinCode(" p4-math ")).toBe("P4MATH");
  });
});

describe("pricing", () => {
  it("formats currencies", () => {
    expect(formatPrice(2500, "NGN")).toBe("₦2,500");
    expect(formatPrice(1.67, "USD")).toBe("US$1.67");
    expect(formatPrice(30, "SZL")).toBe("E30");
  });
  it("Somalia pays in USD", () => expect(currencyForCountry("SO")).toBe("USD"));
  it("every plan has every currency", () => {
    for (const p of PLANS) expect(Object.keys(PLAN_PRICES[p.code]).sort()).toEqual(["NGN", "RWF", "SZL", "TZS", "USD"]);
  });
});

describe("content", () => {
  it("all sample lessons are valid in all languages", () => {
    for (const [key, langs] of Object.entries(SAMPLE_LESSONS))
      for (const [lang, lesson] of Object.entries(langs)) expect(() => validateLesson(lesson), `${key}/${lang}`).not.toThrow();
  });
  it("fractions sample exists in all 5 MVP languages", () => {
    expect(Object.keys(SAMPLE_LESSONS.fractions).sort()).toEqual(["en", "ha", "ig", "ss", "yo"]);
  });
  it("rejects an out-of-range answer index", () => {
    const bad = structuredClone(SAMPLE_LESSONS.fractions.en);
    bad.quiz[0].answer = 9;
    expect(() => validateLesson(bad)).toThrow();
  });
  it("every country level has topics for both subjects", () => {
    for (const [country, levels] of Object.entries(LEVELS))
      for (const l of levels) {
        expect(TOPIC_BANK.math[l.band]?.length, `${country} ${l.id}`).toBeGreaterThan(0);
        expect(TOPIC_BANK.english[l.band]?.length, `${country} ${l.id}`).toBeGreaterThan(0);
      }
  });
});

describe("safety", () => {
  it("blocks personal info and links in child input", () => {
    expect(checkChildInput("my number is 08012345678").ok).toBe(false);
    expect(checkChildInput("email me at a@b.com").ok).toBe(false);
    expect(checkChildInput("http://x.com").ok).toBe(false);
    expect(checkChildInput("   ").ok).toBe(false);
    expect(checkChildInput("x".repeat(400)).ok).toBe(false);
    expect(checkChildInput("Why is 2/5 bigger than 1/5?").ok).toBe(true);
  });
  it("flags unsafe output", () => {
    expect(isSafeOutput("Visit www.example.com")).toBe(false);
    expect(isSafeOutput("A fraction is part of a whole.")).toBe(true);
  });
});

describe("i18n", () => {
  it("interpolates and falls back to English", () => {
    expect(t("ha", "hello", { name: "Musa" })).toBe("Sannu, Musa!");
    expect(t("xx", "hello", { name: "Ada" })).toBe("Hello, Ada!");
  });
  it("every MVP language has the core learner strings", () => {
    const core = ["whoIsLearning", "startLesson", "checkAnswer", "pandaGreeting", "pandaOffline", "yourScore"] as const;
    for (const lang of ["ha", "yo", "ig", "ss"]) for (const k of core) expect(DICTIONARIES[lang][k], `${lang}.${k}`).toBeTruthy();
  });
});
