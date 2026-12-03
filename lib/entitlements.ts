import { FREE_PLAN, FREE_TOPICS_PER_SUBJECT, PLANS, type PlanDef } from "@/lib/curriculum/seed-data";

/**
 * Single source of truth for plan → features (PRD Appendix B, with the team decisions that
 * there is a Free plan and FULL multilingual support is available on every plan, including Free).
 */
export type Tier = "free" | "premium";

export type Entitlements = {
  tier: Tier;
  allTopics: boolean;            // full content library
  freeTopicsPerSubject: number;  // how many topics per subject/level the Free plan unlocks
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
    aiDailyLimit: 3,
    askQuestions: false,
    detailedReports: false,
    adaptiveRecommendations: false,
    offlineDownloads: true,
  };
}

/** Topic is locked when the plan doesn't include it. `indexInSubject` = order within its subject+level (0-based). */
export function isTopicLocked(e: Entitlements, indexInSubject: number, source: "seed" | "teacher" = "seed"): boolean {
  if (source === "teacher") return false; // a child's own teacher's topics are always open
  return !e.allTopics && indexInSubject >= e.freeTopicsPerSubject;
}

type Sub = { status: string; current_period_end: string; plan_code: string } | null | undefined;

function isActive(sub: Sub, now: Date): sub is NonNullable<Sub> {
  return !!sub && sub.status === "active" && new Date(sub.current_period_end) >= now;
}

/** No subscription, or an expired one, means the Free plan. */
export function subscriptionTier(sub: Sub, now = new Date()): Tier {
  if (!isActive(sub, now)) return "free";
  return PLANS.find((p) => p.code === sub.plan_code)?.tier === "premium" ? "premium" : "free";
}

/** The plan the account is on right now (Free when nothing paid is active). */
export function currentPlan(sub: Sub, now = new Date()): PlanDef {
  if (!isActive(sub, now)) return FREE_PLAN;
  return PLANS.find((p) => p.code === sub.plan_code) ?? FREE_PLAN;
}

/** Who a plan covers, for plan cards and checkout. */
export function planAudienceLabel(p: PlanDef): string {
  if (p.kind === "school") return `Every learner in your classes (up to ${p.max_children})`;
  if (p.kind === "family") return `Up to ${p.max_children} children`;
  return "One learner";
}
