import { FREE_TOPICS_PER_SUBJECT } from "@/lib/curriculum/seed-data";

/**
 * Single source of truth for plan → features (PRD Appendix B, with the team decision that
 * FULL multilingual support is available on every plan, including Basic).
 */
export type Tier = "basic" | "premium" | "none";

export type Entitlements = {
  tier: Tier;
  allTopics: boolean;            // full content library
  freeTopicsPerSubject: number;  // how many topics per subject/level Basic unlocks
  allLanguages: true;            // never gated
  aiDailyLimit: number | null;   // null = unlimited
  askQuestions: boolean;         // free-text "ask the panda about this topic"
  detailedReports: boolean;      // parent dashboard detail
  adaptiveRecommendations: boolean;
  offlineDownloads: boolean;
};

export function entitlementsFor(tier: Tier): Entitlements {
  if (tier === "premium") {
    return {
      tier, allTopics: true, freeTopicsPerSubject: Infinity, allLanguages: true,
      aiDailyLimit: null, askQuestions: true, detailedReports: true,
      adaptiveRecommendations: true, offlineDownloads: true,
    };
  }
  return {
    tier,
    allTopics: false,
    freeTopicsPerSubject: FREE_TOPICS_PER_SUBJECT,
    allLanguages: true,
    aiDailyLimit: tier === "basic" ? 3 : 0,
    askQuestions: false,
    detailedReports: false,
    adaptiveRecommendations: false,
    offlineDownloads: tier === "basic",
  };
}

/** Topic is locked when the plan doesn't include it. `indexInSubject` = order within its subject+level (0-based). */
export function isTopicLocked(e: Entitlements, indexInSubject: number, source: "seed" | "teacher" = "seed"): boolean {
  if (source === "teacher") return false; // a child's own teacher's topics are always open
  return !e.allTopics && indexInSubject >= e.freeTopicsPerSubject;
}

export function subscriptionTier(
  sub: { status: string; current_period_end: string; plan_code: string } | null | undefined,
  now = new Date(),
): Tier {
  if (!sub || sub.status !== "active") return "none";
  if (new Date(sub.current_period_end) < now) return "none";
  return sub.plan_code.startsWith("premium") ? "premium" : "basic";
}
